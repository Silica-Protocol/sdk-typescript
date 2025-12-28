import {
  Validator,
  DelegationRequest,
  Delegation,
  StakingRewards,
  TransactionHash,
  Account,
} from '../types';
import { HttpClient } from '../client/httpClient';
import {
  validateAddress,
  validateAmount,
} from '../utils/validation';
import { StakingError, ValidationError } from '../utils/errors';

/**
 * Staking manager for validator operations and delegation
 */
export class StakingManager {
  constructor(private client: HttpClient) {}

  /**
   * Get list of active validators
   * 
   * @param limit - Maximum number of validators to return (default: 100)
   * @param offset - Number of validators to skip (default: 0)
   * @returns Array of validator information
   * 
   * @example
   * ```typescript
   * const validators = await client.staking.getValidators();
   * console.log('Active validators:', validators.length);
   * ```
   */
  async getValidators(limit = 100, offset = 0): Promise<Validator[]> {
    try {
      if (limit <= 0 || limit > 1000) {
        throw new ValidationError('Limit must be between 1 and 1000', 'limit');
      }
      
      if (offset < 0) {
        throw new ValidationError('Offset must be non-negative', 'offset');
      }

      return await this.client.request<Validator[]>(
        'GET',
        '/staking/validators',
        undefined,
        { params: { limit, offset } }
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to get validators',
        undefined,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get validator information by address
   * 
   * @param validatorAddress - Validator address
   * @returns Validator information
   * 
   * @example
   * ```typescript
   * const validator = await client.staking.getValidator('chert_validator_123...');
   * console.log('Validator commission:', validator.commission);
   * ```
   */
  async getValidator(validatorAddress: string): Promise<Validator> {
    try {
      validateAddress(validatorAddress);
      
      return await this.client.request<Validator>(
        'GET',
        `/staking/validator/${validatorAddress}`
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to get validator',
        validatorAddress,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Delegate tokens to a validator
   * 
   * @param request - Delegation request
   * @param delegatorAccount - Account delegating the tokens
   * @returns Transaction hash
   * 
   * @example
   * ```typescript
   * const txHash = await client.staking.delegate({
   *   validatorAddress: 'chert_validator_123...',
   *   amount: '1000.0',
   *   fee: '0.1'
   * }, account);
   * ```
   */
  async delegate(request: DelegationRequest, delegatorAccount: Account): Promise<TransactionHash> {
    try {
      this.validateDelegationRequest(request);
      this.validateAccountForSigning(delegatorAccount);

      const txData = {
        type: 'delegate',
        delegator: delegatorAccount.address,
        validator: request.validatorAddress,
        amount: request.amount,
        fee: request.fee,
        timestamp: Date.now(),
      };

      // TODO: Implement proper transaction signing
      const result = await this.client.request<{ hash: string }>(
        'POST',
        '/staking/delegate',
        txData
      );

      return result.hash;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to delegate tokens',
        request.validatorAddress,
        { error: (error as Error).message, request }
      );
    }
  }

  /**
   * Undelegate tokens from a validator
   * 
   * @param validatorAddress - Validator address to undelegate from
   * @param amount - Amount to undelegate
   * @param fee - Transaction fee
   * @param delegatorAccount - Account undelegating the tokens
   * @returns Transaction hash
   * 
   * @example
   * ```typescript
   * const txHash = await client.staking.undelegate(
   *   'chert_validator_123...',
   *   '500.0',
   *   '0.1',
   *   account
   * );
   * ```
   */
  async undelegate(
    validatorAddress: string,
    amount: string,
    fee: string,
    delegatorAccount: Account
  ): Promise<TransactionHash> {
    try {
      validateAddress(validatorAddress);
      validateAmount(amount);
      validateAmount(fee);
      this.validateAccountForSigning(delegatorAccount);

      const txData = {
        type: 'undelegate',
        delegator: delegatorAccount.address,
        validator: validatorAddress,
        amount,
        fee,
        timestamp: Date.now(),
      };

      // TODO: Implement proper transaction signing
      const result = await this.client.request<{ hash: string }>(
        'POST',
        '/staking/undelegate',
        txData
      );

      return result.hash;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to undelegate tokens',
        validatorAddress,
        { error: (error as Error).message, amount, fee }
      );
    }
  }

  /**
   * Get delegations for an account
   * 
   * @param delegatorAddress - Delegator address
   * @returns Array of delegations
   * 
   * @example
   * ```typescript
   * const delegations = await client.staking.getDelegations('chert_1abc...');
   * console.log('Number of delegations:', delegations.length);
   * ```
   */
  async getDelegations(delegatorAddress: string): Promise<Delegation[]> {
    try {
      validateAddress(delegatorAddress);
      
      return await this.client.request<Delegation[]>(
        'GET',
        `/staking/delegations/${delegatorAddress}`
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to get delegations',
        undefined,
        { error: (error as Error).message, delegatorAddress }
      );
    }
  }

  /**
   * Get staking rewards for an account
   * 
   * @param delegatorAddress - Delegator address
   * @returns Staking rewards information
   * 
   * @example
   * ```typescript
   * const rewards = await client.staking.getRewards('chert_1abc...');
   * console.log('Available rewards:', rewards.available);
   * ```
   */
  async getRewards(delegatorAddress: string): Promise<StakingRewards> {
    try {
      validateAddress(delegatorAddress);
      
      return await this.client.request<StakingRewards>(
        'GET',
        `/staking/rewards/${delegatorAddress}`
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to get staking rewards',
        undefined,
        { error: (error as Error).message, delegatorAddress }
      );
    }
  }

  /**
   * Claim staking rewards
   * 
   * @param validatorAddress - Validator address to claim rewards from
   * @param fee - Transaction fee
   * @param delegatorAccount - Account claiming the rewards
   * @returns Transaction hash
   * 
   * @example
   * ```typescript
   * const txHash = await client.staking.claimRewards(
   *   'chert_validator_123...',
   *   '0.1',
   *   account
   * );
   * ```
   */
  async claimRewards(
    validatorAddress: string,
    fee: string,
    delegatorAccount: Account
  ): Promise<TransactionHash> {
    try {
      validateAddress(validatorAddress);
      validateAmount(fee);
      this.validateAccountForSigning(delegatorAccount);

      const txData = {
        type: 'claim_rewards',
        delegator: delegatorAccount.address,
        validator: validatorAddress,
        fee,
        timestamp: Date.now(),
      };

      // TODO: Implement proper transaction signing
      const result = await this.client.request<{ hash: string }>(
        'POST',
        '/staking/claim_rewards',
        txData
      );

      return result.hash;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new StakingError(
        'Failed to claim rewards',
        validatorAddress,
        { error: (error as Error).message, fee }
      );
    }
  }

  /**
   * Validate delegation request
   */
  private validateDelegationRequest(request: DelegationRequest): void {
    if (!request || typeof request !== 'object') {
      throw new ValidationError('DelegationRequest must be an object', 'request');
    }

    validateAddress(request.validatorAddress);
    validateAmount(request.amount);
    validateAmount(request.fee);
  }

  /**
   * Validate account has required fields for signing
   */
  private validateAccountForSigning(account: Account): void {
    if (!account || typeof account !== 'object') {
      throw new ValidationError('Account must be an object', 'account');
    }

    if (!account.privateKey) {
      throw new StakingError(
        'Account must have private key for signing transactions',
        undefined,
        { address: account.address }
      );
    }
    
    if (!account.address) {
      throw new ValidationError('Account must have address', 'account');
    }
  }
}