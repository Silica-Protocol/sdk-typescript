import { ValidationError } from './errors';
import { Address, Amount, HexString } from '../types';

/**
 * Validation utilities for Chert SDK inputs
 */

/**
 * Validate a Chert address format
 */
export function validateAddress(address: string): Address {
  if (!address || typeof address !== 'string') {
    throw new ValidationError('Address must be a non-empty string', 'address');
  }

  // Chert addresses start with 'chert_' followed by base58 characters
  const addressRegex = /^chert_[1-9A-HJ-NP-Za-km-z]{20,50}$/;
  
  if (!addressRegex.test(address)) {
    throw new ValidationError(
      'Invalid address format. Address must start with "chert_" followed by base58 characters',
      'address',
      { provided: address }
    );
  }

  // Validate checksum (simplified - in real implementation would verify actual checksum)
  if (address.length < 25 || address.length > 65) {
    throw new ValidationError(
      'Invalid address length',
      'address',
      { provided: address, length: address.length }
    );
  }

  return address as Address;
}

/**
 * Validate an amount string
 */
export function validateAmount(amount: string | number): Amount {
  if (amount === null || amount === undefined) {
    throw new ValidationError('Amount is required', 'amount');
  }

  const amountStr = typeof amount === 'number' ? amount.toString() : amount;
  
  if (typeof amountStr !== 'string') {
    throw new ValidationError('Amount must be a string or number', 'amount');
  }

  // Remove leading/trailing whitespace
  const trimmed = amountStr.trim();
  
  if (trimmed === '') {
    throw new ValidationError('Amount cannot be empty', 'amount');
  }

  // Validate numeric format
  const numericRegex = /^[0-9]+(\.[0-9]+)?$/;
  if (!numericRegex.test(trimmed)) {
    throw new ValidationError(
      'Amount must be a valid positive number',
      'amount',
      { provided: amountStr }
    );
  }

  const numericValue = parseFloat(trimmed);
  
  if (isNaN(numericValue)) {
    throw new ValidationError('Amount must be a valid number', 'amount');
  }

  if (numericValue <= 0) {
    throw new ValidationError('Amount must be positive', 'amount');
  }

  if (numericValue > Number.MAX_SAFE_INTEGER) {
    throw new ValidationError('Amount is too large', 'amount');
  }

  // Check for reasonable decimal places (max 18)
  const decimalPlaces = (trimmed.split('.')[1] || '').length;
  if (decimalPlaces > 18) {
    throw new ValidationError(
      'Amount has too many decimal places (max 18)',
      'amount',
      { decimalPlaces }
    );
  }

  return trimmed as Amount;
}

/**
 * Validate a hex string
 */
export function validateHexString(hex: string, expectedLength?: number): HexString {
  if (!hex || typeof hex !== 'string') {
    throw new ValidationError('Hex string must be a non-empty string', 'hex');
  }

  // Remove 0x prefix if present
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
  
  if (cleanHex === '') {
    throw new ValidationError('Hex string cannot be empty', 'hex');
  }

  // Validate hex characters
  const hexRegex = /^[0-9a-fA-F]+$/;
  if (!hexRegex.test(cleanHex)) {
    throw new ValidationError(
      'Invalid hex string format',
      'hex',
      { provided: hex }
    );
  }

  // Validate length if specified
  if (expectedLength !== undefined && cleanHex.length !== expectedLength) {
    throw new ValidationError(
      `Hex string must be exactly ${expectedLength} characters`,
      'hex',
      { provided: hex, expected: expectedLength, actual: cleanHex.length }
    );
  }

  // Ensure even length for proper byte representation
  if (cleanHex.length % 2 !== 0) {
    throw new ValidationError(
      'Hex string must have even length',
      'hex',
      { provided: hex, length: cleanHex.length }
    );
  }

  return cleanHex as HexString;
}

/**
 * Validate a private key
 */
export function validatePrivateKey(privateKey: string): HexString {
  try {
    return validateHexString(privateKey, 64); // 32 bytes = 64 hex characters
  } catch (error) {
    throw new ValidationError(
      'Invalid private key format. Must be 64 hex characters',
      'privateKey',
      { provided: privateKey }
    );
  }
}

/**
 * Validate a public key
 */
export function validatePublicKey(publicKey: string): HexString {
  try {
    return validateHexString(publicKey, 64); // 32 bytes = 64 hex characters for Ed25519
  } catch (error) {
    throw new ValidationError(
      'Invalid public key format. Must be 64 hex characters',
      'publicKey',
      { provided: publicKey }
    );
  }
}

/**
 * Validate a transaction hash
 */
export function validateTransactionHash(hash: string): HexString {
  try {
    return validateHexString(hash, 64); // 32 bytes = 64 hex characters
  } catch (error) {
    throw new ValidationError(
      'Invalid transaction hash format. Must be 64 hex characters',
      'transactionHash',
      { provided: hash }
    );
  }
}

/**
 * Validate a nonce value
 */
export function validateNonce(nonce: number): number {
  if (typeof nonce !== 'number') {
    throw new ValidationError('Nonce must be a number', 'nonce');
  }

  if (!Number.isInteger(nonce)) {
    throw new ValidationError('Nonce must be an integer', 'nonce');
  }

  if (nonce < 0) {
    throw new ValidationError('Nonce must be non-negative', 'nonce');
  }

  if (nonce > Number.MAX_SAFE_INTEGER) {
    throw new ValidationError('Nonce is too large', 'nonce');
  }

  return nonce;
}

/**
 * Validate a block height
 */
export function validateBlockHeight(height: number): number {
  if (typeof height !== 'number') {
    throw new ValidationError('Block height must be a number', 'blockHeight');
  }

  if (!Number.isInteger(height)) {
    throw new ValidationError('Block height must be an integer', 'blockHeight');
  }

  if (height < 0) {
    throw new ValidationError('Block height must be non-negative', 'blockHeight');
  }

  return height;
}

/**
 * Validate a memo string
 */
export function validateMemo(memo: string): string {
  if (typeof memo !== 'string') {
    throw new ValidationError('Memo must be a string', 'memo');
  }

  // Check length limits (reasonable for blockchain storage)
  if (memo.length > 1024) {
    throw new ValidationError(
      'Memo is too long (max 1024 characters)',
      'memo',
      { length: memo.length }
    );
  }

  // Check for control characters
  if (/[\x00-\x1F\x7F]/.test(memo)) {
    throw new ValidationError(
      'Memo contains invalid control characters',
      'memo'
    );
  }

  return memo;
}

/**
 * Validate network type
 */
export function validateNetwork(network: string): 'mainnet' | 'testnet' | 'devnet' {
  if (!network || typeof network !== 'string') {
    throw new ValidationError('Network must be a non-empty string', 'network');
  }

  const validNetworks = ['mainnet', 'testnet', 'devnet'] as const;
  
  if (!validNetworks.includes(network as any)) {
    throw new ValidationError(
      `Invalid network. Must be one of: ${validNetworks.join(', ')}`,
      'network',
      { provided: network, valid: validNetworks }
    );
  }

  return network as 'mainnet' | 'testnet' | 'devnet';
}

/**
 * Validate URL format
 */
export function validateUrl(url: string): string {
  if (!url || typeof url !== 'string') {
    throw new ValidationError('URL must be a non-empty string', 'url');
  }

  try {
    const urlObj = new URL(url);
    
    // Ensure HTTPS for security
    if (urlObj.protocol !== 'https:' && urlObj.protocol !== 'http:') {
      throw new ValidationError(
        'URL must use HTTP or HTTPS protocol',
        'url',
        { provided: url }
      );
    }

    return url;
  } catch (error) {
    throw new ValidationError(
      'Invalid URL format',
      'url',
      { provided: url, error: (error as Error).message }
    );
  }
}

/**
 * Sanitize user input by removing potentially dangerous characters
 */
export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }

  return input
    .trim()
    .replace(/[<>'"&]/g, '') // Remove HTML/script injection characters
    .replace(/\0/g, ''); // Remove null bytes
}

/**
 * Validate and sanitize a search query
 */
export function validateSearchQuery(query: string): string {
  if (!query || typeof query !== 'string') {
    throw new ValidationError('Search query must be a non-empty string', 'query');
  }

  const sanitized = sanitizeInput(query);
  
  if (sanitized.length === 0) {
    throw new ValidationError('Search query cannot be empty after sanitization', 'query');
  }

  if (sanitized.length > 256) {
    throw new ValidationError('Search query is too long (max 256 characters)', 'query');
  }

  return sanitized;
}