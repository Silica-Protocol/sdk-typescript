/**
 * Custom error classes for the Chert SDK
 */

/**
 * Base error class for all Chert SDK errors
 */
export class ChertError extends Error {
  public readonly code: string;
  public readonly details?: any;

  constructor(message: string, code: string, details?: any) {
    super(message);
    this.name = 'ChertError';
    this.code = code;
    this.details = details;

    // Maintain proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ChertError);
    }
  }

  /**
   * Convert error to JSON representation
   */
  toJSON(): object {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      details: this.details,
      stack: this.stack,
    };
  }
}

/**
 * Network-related errors
 */
export class NetworkError extends ChertError {
  constructor(message: string, code: string = 'NETWORK_ERROR', details?: any) {
    super(message, code, details);
    this.name = 'NetworkError';
  }
}

/**
 * Validation errors for user inputs
 */
export class ValidationError extends ChertError {
  constructor(message: string, field?: string, details?: any) {
    super(message, 'VALIDATION_ERROR', { field, ...details });
    this.name = 'ValidationError';
  }
}

/**
 * Cryptographic operation errors
 */
export class CryptographicError extends ChertError {
  constructor(message: string, operation?: string, details?: any) {
    super(message, 'CRYPTOGRAPHIC_ERROR', { operation, ...details });
    this.name = 'CryptographicError';
  }
}

/**
 * Insufficient funds error
 */
export class InsufficientFundsError extends ChertError {
  constructor(available: string, required: string, details?: any) {
    super(
      `Insufficient funds: available ${available}, required ${required}`,
      'INSUFFICIENT_FUNDS',
      { available, required, ...details }
    );
    this.name = 'InsufficientFundsError';
  }
}

/**
 * Transaction-related errors
 */
export class TransactionError extends ChertError {
  constructor(message: string, txHash?: string, details?: any) {
    super(message, 'TRANSACTION_ERROR', { txHash, ...details });
    this.name = 'TransactionError';
  }
}

/**
 * Account-related errors
 */
export class AccountError extends ChertError {
  constructor(message: string, address?: string, details?: any) {
    super(message, 'ACCOUNT_ERROR', { address, ...details });
    this.name = 'AccountError';
  }
}

/**
 * Privacy operation errors
 */
export class PrivacyError extends ChertError {
  constructor(message: string, operation?: string, details?: any) {
    super(message, 'PRIVACY_ERROR', { operation, ...details });
    this.name = 'PrivacyError';
  }
}

/**
 * Staking-related errors
 */
export class StakingError extends ChertError {
  constructor(message: string, validator?: string, details?: any) {
    super(message, 'STAKING_ERROR', { validator, ...details });
    this.name = 'StakingError';
  }
}

/**
 * Governance-related errors
 */
export class GovernanceError extends ChertError {
  constructor(message: string, proposalId?: string, details?: any) {
    super(message, 'GOVERNANCE_ERROR', { proposalId, ...details });
    this.name = 'GovernanceError';
  }
}

/**
 * Error code mappings for common scenarios
 */
export const ErrorCodes = {
  // Network errors
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  TIMEOUT: 'TIMEOUT',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  
  // Validation errors
  INVALID_ADDRESS: 'INVALID_ADDRESS',
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  INVALID_KEY: 'INVALID_KEY',
  INVALID_SIGNATURE: 'INVALID_SIGNATURE',
  
  // Transaction errors
  TRANSACTION_FAILED: 'TRANSACTION_FAILED',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  INVALID_NONCE: 'INVALID_NONCE',
  GAS_LIMIT_EXCEEDED: 'GAS_LIMIT_EXCEEDED',
  
  // Account errors
  ACCOUNT_NOT_FOUND: 'ACCOUNT_NOT_FOUND',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  INVALID_PRIVATE_KEY: 'INVALID_PRIVATE_KEY',
  
  // Privacy errors
  STEALTH_GENERATION_FAILED: 'STEALTH_GENERATION_FAILED',
  ENCRYPTION_FAILED: 'ENCRYPTION_FAILED',
  DECRYPTION_FAILED: 'DECRYPTION_FAILED',
  SCAN_FAILED: 'SCAN_FAILED',
  
  // Staking errors
  VALIDATOR_NOT_FOUND: 'VALIDATOR_NOT_FOUND',
  DELEGATION_FAILED: 'DELEGATION_FAILED',
  UNDELEGATION_FAILED: 'UNDELEGATION_FAILED',
  INSUFFICIENT_STAKE: 'INSUFFICIENT_STAKE',
  
  // Governance errors
  PROPOSAL_NOT_FOUND: 'PROPOSAL_NOT_FOUND',
  VOTING_PERIOD_ENDED: 'VOTING_PERIOD_ENDED',
  ALREADY_VOTED: 'ALREADY_VOTED',
  INSUFFICIENT_VOTING_POWER: 'INSUFFICIENT_VOTING_POWER',
} as const;

/**
 * Check if an error is a Chert SDK error
 */
export function isChertError(error: any): error is ChertError {
  return error instanceof ChertError;
}

/**
 * Extract error information from various error types
 */
export function extractErrorInfo(error: any): { message: string; code?: string; details?: any } {
  if (isChertError(error)) {
    return {
      message: error.message,
      code: error.code,
      details: error.details,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      code: 'UNKNOWN_ERROR',
    };
  }

  return {
    message: String(error),
    code: 'UNKNOWN_ERROR',
  };
}

/**
 * Create a user-friendly error message
 */
export function formatErrorMessage(error: any): string {
  const info = extractErrorInfo(error);
  
  // Map technical error codes to user-friendly messages
  const userFriendlyMessages: Record<string, string> = {
    [ErrorCodes.CONNECTION_FAILED]: 'Unable to connect to the network. Please check your internet connection.',
    [ErrorCodes.TIMEOUT]: 'Request timed out. Please try again.',
    [ErrorCodes.INVALID_ADDRESS]: 'The provided address is not valid.',
    [ErrorCodes.INVALID_AMOUNT]: 'The amount must be a positive number.',
    [ErrorCodes.INSUFFICIENT_FUNDS]: 'Insufficient funds to complete this transaction.',
    [ErrorCodes.TRANSACTION_FAILED]: 'Transaction failed to process. Please try again.',
    [ErrorCodes.ACCOUNT_NOT_FOUND]: 'Account not found on the network.',
    [ErrorCodes.VALIDATOR_NOT_FOUND]: 'Validator not found or is not active.',
    [ErrorCodes.PROPOSAL_NOT_FOUND]: 'Governance proposal not found.',
  };

  return userFriendlyMessages[info.code || ''] || info.message;
}