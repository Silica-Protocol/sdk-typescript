import { ClientConfig, NetworkStatus, Block, Transaction } from '../types';
import { HttpClient } from '../client/httpClient';
import { WalletManager } from '../wallet/walletManager';
import { PrivacyManager } from '../privacy/privacyManager';
import { StakingManager } from '../staking/stakingManager';
import { GovernanceManager } from '../governance/governanceManager';
import { validateUrl, validateNetwork } from '../utils/validation';
import { ChertError } from '../utils/errors';

/**
 * Main client class for interacting with the Chert blockchain
 * 
 * @example
 * ```typescript
 * import { ChertClient } from '@chert/sdk';
 * 
 * const client = new ChertClient({
 *   endpoint: 'https://mainnet.chert.com',
 *   network: 'mainnet'
 * });
 * 
 * // Create a wallet
 * const account = await client.wallet.createAccount();
 * 
 * // Send a transaction
 * const txHash = await client.wallet.sendTransaction({
 *   to: 'chert_1abc...',
 *   amount: '100.0',
 *   fee: '0.1'
 * }, account);
 * ```
 */
export class ChertClient {
  private readonly httpClient: HttpClient;
  
  /** Wallet operations and account management */
  public readonly wallet: WalletManager;
  
  /** Privacy features including stealth addresses */
  public readonly privacy: PrivacyManager;
  
  /** Staking and delegation operations */
  public readonly staking: StakingManager;
  
  /** Governance participation */
  public readonly governance: GovernanceManager;

  /**
   * Create a new Chert client
   * 
   * @param config - Client configuration
   */
  constructor(config: ClientConfig) {
    // Validate configuration
    this.validateConfig(config);
    
    // Create HTTP client
    this.httpClient = new HttpClient(config);
    
    // Initialize managers
    this.wallet = new WalletManager(this.httpClient);
    this.privacy = new PrivacyManager(this.httpClient);
    this.staking = new StakingManager(this.httpClient);
    this.governance = new GovernanceManager(this.httpClient);
  }

  /**
   * Get current network status and health information
   * 
   * @returns Network status including block height, peer count, and sync status
   * 
   * @example
   * ```typescript
   * const status = await client.getNetworkStatus();
   * console.log('Current block height:', status.blockHeight);
   * console.log('Peer count:', status.peerCount);
   * ```
   */
  async getNetworkStatus(): Promise<NetworkStatus> {
    try {
      return await this.httpClient.getNetworkStatus();
    } catch (error) {
      throw new ChertError(
        'Failed to get network status',
        'NETWORK_STATUS_ERROR',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get the latest block information
   * 
   * @returns Latest block data
   * 
   * @example
   * ```typescript
   * const latestBlock = await client.getLatestBlock();
   * console.log('Latest block height:', latestBlock.height);
   * console.log('Block hash:', latestBlock.hash);
   * ```
   */
  async getLatestBlock(): Promise<Block> {
    try {
      return await this.httpClient.getLatestBlock();
    } catch (error) {
      throw new ChertError(
        'Failed to get latest block',
        'LATEST_BLOCK_ERROR',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get block information by height
   * 
   * @param height - Block height to retrieve
   * @returns Block data for the specified height
   * 
   * @example
   * ```typescript
   * const block = await client.getBlock(12345);
   * console.log('Block transactions:', block.transactions);
   * ```
   */
  async getBlock(height: number): Promise<Block> {
    try {
      if (typeof height !== 'number' || height < 0 || !Number.isInteger(height)) {
        throw new ChertError('Block height must be a non-negative integer', 'INVALID_BLOCK_HEIGHT');
      }
      
      return await this.httpClient.getBlock(height);
    } catch (error) {
      if (error instanceof ChertError) {
        throw error;
      }
      throw new ChertError(
        'Failed to get block',
        'GET_BLOCK_ERROR',
        { error: (error as Error).message, height }
      );
    }
  }

  /**
   * Get transaction information by hash
   * 
   * @param hash - Transaction hash to retrieve
   * @returns Transaction data
   * 
   * @example
   * ```typescript
   * const tx = await client.getTransaction('0x1234...');
   * console.log('Transaction status:', tx.status);
   * console.log('Amount:', tx.amount);
   * ```
   */
  async getTransaction(hash: string): Promise<Transaction> {
    try {
      if (!hash || typeof hash !== 'string') {
        throw new ChertError('Transaction hash must be a non-empty string', 'INVALID_TX_HASH');
      }
      
      return await this.httpClient.getTransaction(hash);
    } catch (error) {
      if (error instanceof ChertError) {
        throw error;
      }
      throw new ChertError(
        'Failed to get transaction',
        'GET_TRANSACTION_ERROR',
        { error: (error as Error).message, hash }
      );
    }
  }

  /**
   * Get transaction status by hash
   * 
   * @param hash - Transaction hash
   * @returns Transaction status
   * 
   * @example
   * ```typescript
   * const status = await client.getTransactionStatus('0x1234...');
   * console.log('Status:', status.status);
   * ```
   */
  async getTransactionStatus(hash: string): Promise<{ status: string }> {
    try {
      if (!hash || typeof hash !== 'string') {
        throw new ChertError('Transaction hash must be a non-empty string', 'INVALID_TX_HASH');
      }
      
      return await this.httpClient.getTransactionStatus(hash);
    } catch (error) {
      if (error instanceof ChertError) {
        throw error;
      }
      throw new ChertError(
        'Failed to get transaction status',
        'GET_TX_STATUS_ERROR',
        { error: (error as Error).message, hash }
      );
    }
  }

  /**
   * Check if the client is connected to the network
   * 
   * @returns True if connected and responsive
   * 
   * @example
   * ```typescript
   * const isConnected = await client.isConnected();
   * if (!isConnected) {
   *   console.log('Not connected to network');
   * }
   * ```
   */
  async isConnected(): Promise<boolean> {
    try {
      await this.getNetworkStatus();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Wait for a transaction to be confirmed
   * 
   * @param hash - Transaction hash to wait for
   * @param timeoutMs - Maximum time to wait in milliseconds (default: 60000)
   * @param intervalMs - Polling interval in milliseconds (default: 2000)
   * @returns Transaction data when confirmed
   * 
   * @example
   * ```typescript
   * const txHash = await client.wallet.sendTransaction(...);
   * const confirmedTx = await client.waitForTransaction(txHash);
   * console.log('Transaction confirmed!', confirmedTx);
   * ```
   */
  async waitForTransaction(
    hash: string,
    timeoutMs = 60000,
    intervalMs = 2000
  ): Promise<Transaction> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeoutMs) {
      try {
        const tx = await this.getTransaction(hash);
        
        if (tx.status === 'confirmed') {
          return tx;
        }
        
        if (tx.status === 'failed' || tx.status === 'rejected') {
          throw new ChertError(
            `Transaction ${tx.status}`,
            'TRANSACTION_FAILED',
            { hash, status: tx.status }
          );
        }
        
        // Wait before next poll
        await this.sleep(intervalMs);
      } catch (error) {
        if (error instanceof ChertError && error.code === 'TRANSACTION_FAILED') {
          throw error;
        }
        
        // Continue polling if transaction not found yet
        await this.sleep(intervalMs);
      }
    }
    
    throw new ChertError(
      'Transaction confirmation timeout',
      'CONFIRMATION_TIMEOUT',
      { hash, timeoutMs }
    );
  }

  /**
   * Get current client configuration
   * 
   * @returns Client configuration object
   */
  getConfig(): ClientConfig {
    return this.httpClient.getConfig();
  }

  /**
   * Update client configuration
   * 
   * @param newConfig - Partial configuration to update
   * 
   * @example
   * ```typescript
   * client.updateConfig({
   *   timeout: 60000,
   *   headers: { 'X-Custom-Header': 'value' }
   * });
   * ```
   */
  updateConfig(newConfig: Partial<ClientConfig>): void {
    if (newConfig.endpoint) {
      validateUrl(newConfig.endpoint);
    }
    
    if (newConfig.network) {
      validateNetwork(newConfig.network);
    }
    
    this.httpClient.updateConfig(newConfig);
  }

  /**
   * Get version information
   * 
   * @returns SDK version and network protocol version
   */
  getVersion(): { sdk: string; protocol?: string } {
    return {
      sdk: '0.1.0',
      // Protocol version would be fetched from network status
    };
  }

  /**
   * Validate client configuration
   */
  private validateConfig(config: ClientConfig): void {
    if (!config || typeof config !== 'object') {
      throw new ChertError('Configuration must be an object', 'INVALID_CONFIG');
    }

    // Validate required fields
    if (!config.endpoint) {
      throw new ChertError('Endpoint is required', 'MISSING_ENDPOINT');
    }

    if (!config.network) {
      throw new ChertError('Network is required', 'MISSING_NETWORK');
    }

    // Use validation utilities
    validateUrl(config.endpoint);
    validateNetwork(config.network);

    // Validate optional fields
    if (config.timeout !== undefined) {
      if (typeof config.timeout !== 'number' || config.timeout <= 0) {
        throw new ChertError('Timeout must be a positive number', 'INVALID_TIMEOUT');
      }
    }

    if (config.apiKey !== undefined && typeof config.apiKey !== 'string') {
      throw new ChertError('API key must be a string', 'INVALID_API_KEY');
    }

    if (config.headers !== undefined) {
      if (typeof config.headers !== 'object' || config.headers === null) {
        throw new ChertError('Headers must be an object', 'INVALID_HEADERS');
      }
    }
  }

  /**
   * Sleep utility for polling
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}