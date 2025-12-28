import {
  Account,
  Balance,
  TransactionRequest,
  TransactionHash,
  Fee,
  Transaction,
} from '../types';
import { HttpClient } from '../client/httpClient';
import {
  generateKeyPair,
  generateMnemonic,
  keyPairFromMnemonic,
  keyPairFromSecretKey,
  publicKeyToAddress,
  signData,
  hashString,
  validateMnemonicPhrase,
} from '../utils/crypto';
import {
  validateAddress,
  validateAmount,
  validatePrivateKey,
  validateNonce,
  validateMemo,
} from '../utils/validation';
import {
  AccountError,
  TransactionError,
  ValidationError,
  InsufficientFundsError,
} from '../utils/errors';

/**
 * Wallet manager for account operations and transaction management
 */
export class WalletManager {
  constructor(private client: HttpClient) {}

  /**
   * Create a new account with generated keys
   */
  async createAccount(): Promise<Account> {
    try {
      const keyPair = generateKeyPair();
      const address = publicKeyToAddress(keyPair.public);

      return {
        address,
        publicKey: keyPair.public,
        privateKey: keyPair.secret,
      };
    } catch (error) {
      throw new AccountError(
        'Failed to create account',
        undefined,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Create an account from a mnemonic phrase
   */
  async createAccountFromMnemonic(mnemonic: string, accountIndex = 0): Promise<Account> {
    try {
      if (!validateMnemonicPhrase(mnemonic)) {
        throw new ValidationError('Invalid mnemonic phrase', 'mnemonic');
      }

      const keyPair = keyPairFromMnemonic(mnemonic, accountIndex);
      const address = publicKeyToAddress(keyPair.public);

      return {
        address,
        publicKey: keyPair.public,
        privateKey: keyPair.secret,
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new AccountError(
        'Failed to create account from mnemonic',
        undefined,
        { error: (error as Error).message, accountIndex }
      );
    }
  }

  /**
   * Import an account from a private key
   */
  async importAccount(privateKey: string): Promise<Account> {
    try {
      validatePrivateKey(privateKey);
      
      const keyPair = keyPairFromSecretKey(privateKey);
      const address = publicKeyToAddress(keyPair.public);

      return {
        address,
        publicKey: keyPair.public,
        privateKey: keyPair.secret,
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new AccountError(
        'Failed to import account',
        undefined,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Generate a new mnemonic phrase for wallet creation
   */
  generateMnemonic(): string {
    return generateMnemonic();
  }

  /**
   * Validate a mnemonic phrase
   */
  validateMnemonic(mnemonic: string): boolean {
    return validateMnemonicPhrase(mnemonic);
  }

  /**
   * Get account balance
   */
  async getBalance(address: string): Promise<Balance> {
    try {
      validateAddress(address);
      
      return await this.client.request<Balance>('GET', `/account/${address}/balance`);
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new AccountError(
        'Failed to get account balance',
        address,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get account information
   */
  async getAccount(address: string): Promise<Account> {
    try {
      validateAddress(address);
      
      const accountData = await this.client.request<any>('GET', `/account/${address}`);
      
      return {
        address: accountData.address,
        publicKey: accountData.publicKey,
        // Private key not returned for security
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new AccountError(
        'Failed to get account information',
        address,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get transaction history for an account
   */
  async getTransactionHistory(
    address: string,
    limit = 50,
    offset = 0
  ): Promise<Transaction[]> {
    try {
      validateAddress(address);
      
      if (limit <= 0 || limit > 1000) {
        throw new ValidationError('Limit must be between 1 and 1000', 'limit');
      }
      
      if (offset < 0) {
        throw new ValidationError('Offset must be non-negative', 'offset');
      }

      return await this.client.request<Transaction[]>(
        'GET',
        `/account/${address}/transactions`,
        undefined,
        { params: { limit, offset } }
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new AccountError(
        'Failed to get transaction history',
        address,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Estimate transaction fee
   */
  async estimateFee(request: TransactionRequest): Promise<Fee> {
    try {
      this.validateTransactionRequest(request);
      
      return await this.client.request<Fee>('POST', '/transaction/estimate_fee', {
        to: request.to,
        amount: request.amount,
        memo: request.memo,
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new TransactionError(
        'Failed to estimate transaction fee',
        undefined,
        { error: (error as Error).message, request }
      );
    }
  }

  /**
   * Send a transaction
   */
  async sendTransaction(
    request: TransactionRequest,
    senderAccount: Account
  ): Promise<TransactionHash> {
    try {
      this.validateTransactionRequest(request);
      this.validateAccountForSigning(senderAccount);

      // Get current nonce if not provided
      let nonce = request.nonce;
      if (nonce === undefined) {
        nonce = await this.getNextNonce(senderAccount.address);
      } else {
        validateNonce(nonce);
      }

      // Check balance
      await this.checkSufficientBalance(senderAccount.address, request.amount, request.fee);

      // Create transaction data for signing
      const transactionData = {
        from: senderAccount.address,
        to: request.to,
        amount: request.amount,
        fee: request.fee,
        memo: request.memo || '',
        nonce,
        timestamp: Date.now(),
      };

      // Sign transaction
      const signature = this.signTransaction(transactionData, senderAccount.privateKey!);

      // Submit transaction
      const txHash = await this.client.request<{ hash: string }>(
        'POST',
        '/transaction/send',
        {
          ...transactionData,
          signature,
        }
      );

      return txHash.hash;
    } catch (error) {
      if (
        error instanceof ValidationError ||
        error instanceof InsufficientFundsError
      ) {
        throw error;
      }
      throw new TransactionError(
        'Failed to send transaction',
        undefined,
        { error: (error as Error).message, request }
      );
    }
  }

  /**
   * Get the next nonce for an account
   */
  async getNextNonce(address: string): Promise<number> {
    try {
      validateAddress(address);
      
      const result = await this.client.request<{ nonce: number }>(
        'GET',
        `/account/${address}/nonce`
      );
      
      return result.nonce;
    } catch (error) {
      throw new AccountError(
        'Failed to get next nonce',
        address,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Check if account has sufficient balance for transaction
   */
  private async checkSufficientBalance(
    address: string,
    amount: string,
    fee: string
  ): Promise<void> {
    const balance = await this.getBalance(address);
    const required = (parseFloat(amount) + parseFloat(fee)).toString();
    
    if (parseFloat(balance.available) < parseFloat(required)) {
      throw new InsufficientFundsError(balance.available, required, {
        address,
        amount,
        fee,
      });
    }
  }

  /**
   * Validate transaction request
   */
  private validateTransactionRequest(request: TransactionRequest): void {
    validateAddress(request.to);
    validateAmount(request.amount);
    validateAmount(request.fee);
    
    if (request.memo !== undefined) {
      validateMemo(request.memo);
    }
    
    if (request.nonce !== undefined) {
      validateNonce(request.nonce);
    }
  }

  /**
   * Validate account has required fields for signing
   */
  private validateAccountForSigning(account: Account): void {
    if (!account.privateKey) {
      throw new AccountError(
        'Account must have private key for signing transactions',
        account.address
      );
    }
    
    if (!account.publicKey) {
      throw new AccountError(
        'Account must have public key',
        account.address
      );
    }
  }

  /**
   * Sign transaction data
   */
  private signTransaction(transactionData: any, privateKey: string): string {
    try {
      // Create deterministic transaction hash
      const transactionString = JSON.stringify(transactionData, Object.keys(transactionData).sort());
      const transactionHash = hashString(transactionString);
      
      // Sign the hash
      const dataToSign = new TextEncoder().encode(transactionHash);
      return signData(dataToSign, privateKey);
    } catch (error) {
      throw new TransactionError(
        'Failed to sign transaction',
        undefined,
        { error: (error as Error).message }
      );
    }
  }
}