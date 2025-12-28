/**
 * @fileoverview Chert SDK - Official TypeScript SDK for Chert blockchain
 * @version 0.1.0
 * @author Chert Team
 * @license MIT
 */

import { ChertClient } from './client/chertClient';

// Export main client
export { ChertClient } from './client/chertClient';
export { WalletManager } from './wallet/walletManager';
export { PrivacyManager } from './privacy/privacyManager';
export { StakingManager } from './staking/stakingManager';
export { GovernanceManager } from './governance/governanceManager';

// Export HTTP client for advanced usage
export { HttpClient } from './client/httpClient';

// Export all types
export * from './types';

// Export utilities
export * from './utils/errors';
export * from './utils/validation';
export * from './utils/crypto';

// Export version information
export const SDK_VERSION = '0.1.0';

/**
 * Create a new Chert client with default configuration
 * 
 * @param endpoint - Network endpoint URL
 * @param network - Network type ('mainnet', 'testnet', 'devnet')
 * @param options - Additional client options
 * @returns Configured ChertClient instance
 * 
 * @example
 * ```typescript
 * import { createClient } from '@chert/sdk';
 * 
 * const client = createClient('https://mainnet.chert.com', 'mainnet');
 * const account = await client.wallet.createAccount();
 * ```
 */
export function createClient(
  endpoint: string,
  network: 'mainnet' | 'testnet' | 'devnet',
  options?: {
    timeout?: number;
    apiKey?: string;
    headers?: Record<string, string>;
  }
) {
  return new ChertClient({
    endpoint,
    network,
    ...options,
  });
}

/**
 * Utility to check if an error is from the Chert SDK
 * 
 * @param error - Error to check
 * @returns True if error is a ChertError
 * 
 * @example
 * ```typescript
 * import { isChertError } from '@chert/sdk';
 * 
 * try {
 *   await client.wallet.sendTransaction(...);
 * } catch (error) {
 *   if (isChertError(error)) {
 *     console.log('Chert error:', error.code, error.message);
 *   }
 * }
 * ```
 */
export { isChertError } from './utils/errors';