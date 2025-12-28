import {
  Proposal,
  VoteRequest,
  VoteOption,
  TransactionHash,
  Account,
} from '../types';
import { HttpClient } from '../client/httpClient';
import {
  validateAmount,
} from '../utils/validation';
import { GovernanceError, ValidationError } from '../utils/errors';

/**
 * Governance manager for proposal creation and voting
 */
export class GovernanceManager {
  constructor(private client: HttpClient) {}

  /**
   * Get list of governance proposals
   * 
   * @param status - Filter by proposal status (optional)
   * @param limit - Maximum number of proposals to return (default: 50)
   * @param offset - Number of proposals to skip (default: 0)
   * @returns Array of proposals
   * 
   * @example
   * ```typescript
   * const proposals = await client.governance.getProposals('voting');
   * console.log('Active proposals:', proposals.length);
   * ```
   */
  async getProposals(
    status?: 'voting' | 'passed' | 'rejected' | 'executed' | 'failed',
    limit = 50,
    offset = 0
  ): Promise<Proposal[]> {
    try {
      if (limit <= 0 || limit > 1000) {
        throw new ValidationError('Limit must be between 1 and 1000', 'limit');
      }
      
      if (offset < 0) {
        throw new ValidationError('Offset must be non-negative', 'offset');
      }

      const params: any = { limit, offset };
      if (status) {
        params.status = status;
      }

      return await this.client.request<Proposal[]>(
        'GET',
        '/governance/proposals',
        undefined,
        { params }
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new GovernanceError(
        'Failed to get proposals',
        undefined,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get proposal by ID
   * 
   * @param proposalId - Proposal ID
   * @returns Proposal information
   * 
   * @example
   * ```typescript
   * const proposal = await client.governance.getProposal('prop_123');
   * console.log('Proposal title:', proposal.title);
   * console.log('Voting ends:', proposal.votingEndTime);
   * ```
   */
  async getProposal(proposalId: string): Promise<Proposal> {
    try {
      if (!proposalId || typeof proposalId !== 'string') {
        throw new ValidationError('Proposal ID must be a non-empty string', 'proposalId');
      }
      
      return await this.client.request<Proposal>(
        'GET',
        `/governance/proposal/${proposalId}`
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new GovernanceError(
        'Failed to get proposal',
        proposalId,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Create a new governance proposal
   * 
   * @param title - Proposal title
   * @param description - Proposal description
   * @param deposit - Required deposit amount
   * @param fee - Transaction fee
   * @param proposerAccount - Account creating the proposal
   * @returns Transaction hash
   * 
   * @example
   * ```typescript
   * const txHash = await client.governance.createProposal(
   *   'Increase block size',
   *   'Proposal to increase the maximum block size to improve throughput...',
   *   '10000.0',
   *   '1.0',
   *   account
   * );
   * ```
   */
  async createProposal(
    title: string,
    description: string,
    deposit: string,
    fee: string,
    proposerAccount: Account
  ): Promise<TransactionHash> {
    try {
      this.validateProposalData(title, description);
      validateAmount(deposit);
      validateAmount(fee);
      this.validateAccountForSigning(proposerAccount);

      const txData = {
        type: 'create_proposal',
        proposer: proposerAccount.address,
        title,
        description,
        deposit,
        fee,
        timestamp: Date.now(),
      };

      // TODO: Implement proper transaction signing
      const result = await this.client.request<{ hash: string }>(
        'POST',
        '/governance/proposal',
        txData
      );

      return result.hash;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new GovernanceError(
        'Failed to create proposal',
        undefined,
        { error: (error as Error).message, title }
      );
    }
  }

  /**
   * Vote on a governance proposal
   * 
   * @param request - Vote request
   * @param voterAccount - Account casting the vote
   * @returns Transaction hash
   * 
   * @example
   * ```typescript
   * const txHash = await client.governance.vote({
   *   proposalId: 'prop_123',
   *   option: 'yes',
   *   fee: '0.1'
   * }, account);
   * ```
   */
  async vote(request: VoteRequest, voterAccount: Account): Promise<TransactionHash> {
    try {
      this.validateVoteRequest(request);
      this.validateAccountForSigning(voterAccount);

      const txData = {
        type: 'vote',
        voter: voterAccount.address,
        proposalId: request.proposalId,
        option: request.option,
        fee: request.fee,
        timestamp: Date.now(),
      };

      // TODO: Implement proper transaction signing
      const result = await this.client.request<{ hash: string }>(
        'POST',
        '/governance/vote',
        txData
      );

      return result.hash;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new GovernanceError(
        'Failed to cast vote',
        request.proposalId,
        { error: (error as Error).message, request }
      );
    }
  }

  /**
   * Get voting power for an account
   * 
   * @param address - Account address
   * @param proposalId - Proposal ID (optional, for historical voting power)
   * @returns Voting power amount
   * 
   * @example
   * ```typescript
   * const votingPower = await client.governance.getVotingPower('chert_1abc...');
   * console.log('Voting power:', votingPower);
   * ```
   */
  async getVotingPower(address: string, proposalId?: string): Promise<{ votingPower: string }> {
    try {
      if (!address || typeof address !== 'string') {
        throw new ValidationError('Address must be a non-empty string', 'address');
      }

      const params = proposalId ? { proposalId } : {};
      
      return await this.client.request<{ votingPower: string }>(
        'GET',
        `/governance/voting_power/${address}`,
        undefined,
        { params }
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new GovernanceError(
        'Failed to get voting power',
        proposalId,
        { error: (error as Error).message, address }
      );
    }
  }

  /**
   * Get vote history for an account
   * 
   * @param address - Account address
   * @param limit - Maximum number of votes to return (default: 50)
   * @param offset - Number of votes to skip (default: 0)
   * @returns Array of vote records
   * 
   * @example
   * ```typescript
   * const votes = await client.governance.getVoteHistory('chert_1abc...');
   * console.log('Vote history:', votes);
   * ```
   */
  async getVoteHistory(
    address: string,
    limit = 50,
    offset = 0
  ): Promise<Array<{ proposalId: string; option: VoteOption; timestamp: string }>> {
    try {
      if (!address || typeof address !== 'string') {
        throw new ValidationError('Address must be a non-empty string', 'address');
      }
      
      if (limit <= 0 || limit > 1000) {
        throw new ValidationError('Limit must be between 1 and 1000', 'limit');
      }
      
      if (offset < 0) {
        throw new ValidationError('Offset must be non-negative', 'offset');
      }

      return await this.client.request<Array<{
        proposalId: string;
        option: VoteOption;
        timestamp: string;
      }>>(
        'GET',
        `/governance/votes/${address}`,
        undefined,
        { params: { limit, offset } }
      );
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new GovernanceError(
        'Failed to get vote history',
        undefined,
        { error: (error as Error).message, address }
      );
    }
  }

  /**
   * Get governance parameters
   * 
   * @returns Current governance parameters
   * 
   * @example
   * ```typescript
   * const params = await client.governance.getParameters();
   * console.log('Minimum deposit:', params.minDeposit);
   * console.log('Voting period:', params.votingPeriod);
   * ```
   */
  async getParameters(): Promise<{
    minDeposit: string;
    votingPeriod: string;
    quorum: string;
    threshold: string;
    vetoThreshold: string;
  }> {
    try {
      return await this.client.request<{
        minDeposit: string;
        votingPeriod: string;
        quorum: string;
        threshold: string;
        vetoThreshold: string;
      }>('GET', '/governance/parameters');
    } catch (error) {
      throw new GovernanceError(
        'Failed to get governance parameters',
        undefined,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Validate proposal data
   */
  private validateProposalData(title: string, description: string): void {
    if (!title || typeof title !== 'string') {
      throw new ValidationError('Title must be a non-empty string', 'title');
    }
    
    if (title.length > 200) {
      throw new ValidationError('Title must be 200 characters or less', 'title');
    }
    
    if (!description || typeof description !== 'string') {
      throw new ValidationError('Description must be a non-empty string', 'description');
    }
    
    if (description.length > 10000) {
      throw new ValidationError('Description must be 10000 characters or less', 'description');
    }
  }

  /**
   * Validate vote request
   */
  private validateVoteRequest(request: VoteRequest): void {
    if (!request || typeof request !== 'object') {
      throw new ValidationError('VoteRequest must be an object', 'request');
    }

    if (!request.proposalId || typeof request.proposalId !== 'string') {
      throw new ValidationError('Proposal ID must be a non-empty string', 'proposalId');
    }

    const validOptions: VoteOption[] = ['yes', 'no', 'abstain', 'no_with_veto'];
    if (!validOptions.includes(request.option)) {
      throw new ValidationError(
        `Vote option must be one of: ${validOptions.join(', ')}`,
        'option'
      );
    }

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
      throw new GovernanceError(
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