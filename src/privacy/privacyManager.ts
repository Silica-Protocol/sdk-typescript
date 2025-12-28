import {
  StealthKeys,
  StealthAccount,
  PrivateTransactionRequest,
  PrivateTransaction,
  BlockRange,
  Balance,
  TransactionHash,
  PrivacyLevel,
} from '../types';
import { HttpClient } from '../client/httpClient';
import {
  generateKeyPair,
  encryptData,
  decryptData,
  generateSharedSecret,
  deriveKey,
  randomBytes,
  hashString,
  signData,
  secureWipe,
} from '../utils/crypto';
import {
  validateAddress,
  validateAmount,
  validateNonce,
  validateBlockHeight,
} from '../utils/validation';
import { PrivacyError, ValidationError } from '../utils/errors';

/**
 * Privacy manager for stealth addresses and encrypted transactions
 */
export class PrivacyManager {
  constructor(private client: HttpClient) {}

  /**
   * Create a new stealth account with generated keys
   */
  async createStealthAccount(): Promise<StealthAccount> {
    try {
      const viewKeypair = generateKeyPair();
      const spendKeypair = generateKeyPair();

      const keys: StealthKeys = {
        viewKeypair,
        spendKeypair,
      };

      // Generate stealth address from spend public key
      const address = this.generateStealthAddress(spendKeypair.public);

      return {
        address,
        viewKey: viewKeypair.public,
        spendPublicKey: spendKeypair.public,
        keys,
      };
    } catch (error) {
      throw new PrivacyError(
        'Failed to create stealth account',
        'stealth_creation',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Import stealth account from existing keys
   */
  async importStealthAccount(keys: StealthKeys): Promise<StealthAccount> {
    try {
      this.validateStealthKeys(keys);

      const address = this.generateStealthAddress(keys.spendKeypair.public);

      return {
        address,
        viewKey: keys.viewKeypair.public,
        spendPublicKey: keys.spendKeypair.public,
        keys,
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new PrivacyError(
        'Failed to import stealth account',
        'stealth_import',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Send a private transaction using stealth addresses
   */
  async sendPrivateTransaction(request: PrivateTransactionRequest): Promise<TransactionHash> {
    try {
      this.validatePrivateTransactionRequest(request);

      // Generate ephemeral keypair for this transaction
      const ephemeralKeypair = generateKeyPair();

      // Generate shared secret with recipient
      const sharedSecret = generateSharedSecret(
        ephemeralKeypair.secret,
        request.recipientViewKey
      );

      // Derive encryption key
      const encryptionKey = deriveKey(
        sharedSecret,
        'chert_privacy_v1',
        'transaction_encryption'
      );

      // Create transaction payload
      const payload = {
        amount: request.amount,
        memo: request.memo || '',
        sender: request.senderKeys.spendKeypair.public,
        timestamp: Date.now(),
      };

      let encryptedPayload: { encrypted: string; nonce: string } | undefined;

      // Encrypt payload if required
      if (request.privacyLevel === 'encrypted') {
        const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
        encryptedPayload = encryptData(payloadBytes, encryptionKey);
        
        // Securely wipe the encryption key
        secureWipe(encryptionKey);
      }

      // Create stealth address for recipient
      const stealthAddress = this.deriveStealthAddress(
        request.recipientViewKey,
        ephemeralKeypair.public
      );

      // Create transaction data for signing
      const transactionData = {
        type: 'private',
        from: this.generateStealthAddress(request.senderKeys.spendKeypair.public),
        to: stealthAddress,
        amount: request.privacyLevel === 'stealth' ? request.amount : '0', // Hide amount in encrypted mode
        fee: request.fee,
        nonce: request.nonce,
        ephemeralPublicKey: ephemeralKeypair.public,
        encryptedPayload: encryptedPayload,
        privacyLevel: request.privacyLevel,
        timestamp: Date.now(),
      };

      // Sign transaction with sender's spend key
      const signature = this.signPrivateTransaction(
        transactionData,
        request.senderKeys.spendKeypair.secret
      );

      // Submit via JSON-RPC
      const result = await this.client.rpc<{ tx_hash: string }>(
        'send_private_transaction',
        {
          ...transactionData,
          signature,
        }
      );

      return result.tx_hash;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new PrivacyError(
        'Failed to send private transaction',
        'private_transaction',
        { error: (error as Error).message, request }
      );
    }
  }

  /**
   * Scan for transactions belonging to stealth keys
   */
  async scanForTransactions(
    keys: StealthKeys,
    range?: BlockRange
  ): Promise<PrivateTransaction[]> {
    try {
      this.validateStealthKeys(keys);

      if (range) {
        validateBlockHeight(range.fromBlock);
        validateBlockHeight(range.toBlock);
        
        if (range.fromBlock > range.toBlock) {
          throw new ValidationError('fromBlock must be <= toBlock', 'blockRange');
        }
      }

      // Call JSON-RPC scan method
      const result = await this.client.rpc<{
        transactions: any[];
        total_balance: string;
        total_scanned: number;
        owned_count: number;
      }>('scan_for_transactions', {
        stealth_keys: {
          view_keypair: {
            public: keys.viewKeypair.public,
            secret: keys.viewKeypair.secret,
          },
          spend_keypair: {
            public: keys.spendKeypair.public,
            secret: keys.spendKeypair.secret,
          },
        },
        from_block: range?.fromBlock,
        to_block: range?.toBlock,
      });

      // Decrypt and parse transactions
      const transactions: PrivateTransaction[] = [];

      for (const tx of result.transactions) {
        try {
          const decryptedTx = await this.decryptTransaction(tx, keys);
          transactions.push(decryptedTx);
        } catch (decryptError) {
          // Skip transactions that cannot be decrypted (not for us)
          continue;
        }
      }

      return transactions;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new PrivacyError(
        'Failed to scan for transactions',
        'transaction_scanning',
        { error: (error as Error).message, range }
      );
    }
  }

  /**
   * Get private balance for stealth keys
   */
  async getPrivateBalance(keys: StealthKeys): Promise<Balance> {
    try {
      this.validateStealthKeys(keys);

      const result = await this.client.rpc<{
        balance: string;
        transaction_count: number;
        last_scanned_blocks: number;
      }>('get_private_balance', {
        stealth_keys: {
          view_keypair: {
            public: keys.viewKeypair.public,
            secret: keys.viewKeypair.secret,
          },
          spend_keypair: {
            public: keys.spendKeypair.public,
            secret: keys.spendKeypair.secret,
          },
        },
      });

      return {
        available: result.balance,
        pending: '0', // TODO: Calculate pending from mempool
        total: result.balance,
      };
    } catch (error) {
      throw new PrivacyError(
        'Failed to get private balance',
        'balance_query',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Export view key for sharing (allows others to scan for your transactions)
   */
  async exportViewKey(keys: StealthKeys): Promise<{ viewKey: string; address: string }> {
    try {
      this.validateStealthKeys(keys);

      const result = await this.client.rpc<{
        view_key: string;
        address: string;
      }>('export_view_key', {
        stealth_keys: {
          view_keypair: {
            public: keys.viewKeypair.public,
            secret: keys.viewKeypair.secret,
          },
          spend_keypair: {
            public: keys.spendKeypair.public,
            secret: keys.spendKeypair.secret,
          },
        },
      });

      return {
        viewKey: result.view_key,
        address: result.address,
      };
    } catch (error) {
      throw new PrivacyError(
        'Failed to export view key',
        'view_key_export',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Generate stealth address from spend public key
   */
  private generateStealthAddress(spendPublicKey: string): string {
    try {
      const addressHash = hashString('stealth:' + spendPublicKey);
      return 'chert_stealth_' + addressHash.substring(0, 40);
    } catch (error) {
      throw new PrivacyError(
        'Failed to generate stealth address',
        'address_generation',
        { error: (error as Error).message, spendPublicKey }
      );
    }
  }

  /**
   * Derive a one-time stealth address for a transaction
   */
  private deriveStealthAddress(viewPublicKey: string, ephemeralPublicKey: string): string {
    try {
      const combined = viewPublicKey + ephemeralPublicKey;
      const addressHash = hashString('stealth_derived:' + combined);
      return 'chert_stealth_' + addressHash.substring(0, 40);
    } catch (error) {
      throw new PrivacyError(
        'Failed to derive stealth address',
        'address_derivation',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Decrypt a private transaction
   */
  private async decryptTransaction(tx: any, keys: StealthKeys): Promise<PrivateTransaction> {
    try {
      if (!tx.encryptedPayload) {
        // Stealth transaction without encryption
        return {
          txId: tx.tx_id,
          amount: tx.amount,
          memo: tx.memo,
          sender: tx.sender,
          timestamp: tx.timestamp,
          fee: tx.fee,
        };
      }

      // Generate shared secret for decryption
      const sharedSecret = generateSharedSecret(
        keys.viewKeypair.secret,
        tx.ephemeralPublicKey
      );

      // Derive decryption key
      const decryptionKey = deriveKey(
        sharedSecret,
        'chert_privacy_v1',
        'transaction_encryption'
      );

      // Decrypt payload
      const decryptedBytes = decryptData(
        tx.encryptedPayload.encrypted,
        tx.encryptedPayload.nonce,
        decryptionKey
      );

      // Securely wipe the decryption key
      secureWipe(decryptionKey);

      // Parse decrypted data
      const decryptedPayload = JSON.parse(new TextDecoder().decode(decryptedBytes));

      return {
        txId: tx.tx_id,
        amount: decryptedPayload.amount,
        memo: decryptedPayload.memo,
        sender: decryptedPayload.sender,
        timestamp: decryptedPayload.timestamp,
        fee: tx.fee,
      };
    } catch (error) {
      throw new PrivacyError(
        'Failed to decrypt transaction',
        'transaction_decryption',
        { error: (error as Error).message, txId: tx.tx_id }
      );
    }
  }

  /**
   * Sign a private transaction
   */
  private signPrivateTransaction(transactionData: any, spendSecretKey: string): string {
    try {
      const transactionString = JSON.stringify(
        transactionData,
        Object.keys(transactionData).sort()
      );
      const transactionHash = hashString(transactionString);
      const dataToSign = new TextEncoder().encode(transactionHash);
      
      return signData(dataToSign, spendSecretKey);
    } catch (error) {
      throw new PrivacyError(
        'Failed to sign private transaction',
        'transaction_signing',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Validate stealth keys structure
   */
  private validateStealthKeys(keys: StealthKeys): void {
    if (!keys || typeof keys !== 'object') {
      throw new ValidationError('StealthKeys must be an object', 'stealthKeys');
    }

    if (!keys.viewKeypair || !keys.spendKeypair) {
      throw new ValidationError(
        'StealthKeys must contain viewKeypair and spendKeypair',
        'stealthKeys'
      );
    }

    // Validate keypair structure
    this.validateKeypair(keys.viewKeypair, 'viewKeypair');
    this.validateKeypair(keys.spendKeypair, 'spendKeypair');
  }

  /**
   * Validate keypair structure
   */
  private validateKeypair(keypair: any, field: string): void {
    if (!keypair || typeof keypair !== 'object') {
      throw new ValidationError(`${field} must be an object`, field);
    }

    if (!keypair.public || !keypair.secret) {
      throw new ValidationError(
        `${field} must contain public and secret keys`,
        field
      );
    }

    if (typeof keypair.public !== 'string' || typeof keypair.secret !== 'string') {
      throw new ValidationError(
        `${field} keys must be strings`,
        field
      );
    }
  }

  /**
   * Validate private transaction request
   */
  private validatePrivateTransactionRequest(request: PrivateTransactionRequest): void {
    if (!request || typeof request !== 'object') {
      throw new ValidationError('PrivateTransactionRequest must be an object', 'request');
    }

    this.validateStealthKeys(request.senderKeys);
    
    if (!request.recipientViewKey || typeof request.recipientViewKey !== 'string') {
      throw new ValidationError('recipientViewKey must be a string', 'recipientViewKey');
    }

    validateAmount(request.amount);
    validateAmount(request.fee);
    validateNonce(request.nonce);

    if (!['stealth', 'encrypted'].includes(request.privacyLevel)) {
      throw new ValidationError(
        'privacyLevel must be "stealth" or "encrypted"',
        'privacyLevel'
      );
    }
  }
}