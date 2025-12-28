/**
 * Core type definitions for the Chert SDK
 */

/**
 * Network configuration types
 */
export type Network = 'mainnet' | 'testnet' | 'devnet';

/**
 * Client configuration interface
 */
export interface ClientConfig {
  /** Network endpoint URL */
  endpoint: string;
  /** Network type */
  network: Network;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** API key for authenticated requests */
  apiKey?: string;
  /** Custom headers */
  headers?: Record<string, string>;
}

/**
 * Account and wallet types
 */
export interface Account {
  /** Account address */
  address: string;
  /** Public key */
  publicKey: string;
  /** Private key (only available for owned accounts) */
  privateKey?: string;
}

export interface Balance {
  /** Available balance */
  available: string;
  /** Pending balance */
  pending: string;
  /** Total balance */
  total: string;
}

/**
 * Transaction types
 */
export interface TransactionRequest {
  /** Recipient address */
  to: string;
  /** Amount to send */
  amount: string;
  /** Transaction fee */
  fee: string;
  /** Optional memo */
  memo?: string;
  /** Nonce (auto-calculated if not provided) */
  nonce?: number;
}

export interface Transaction {
  /** Transaction hash */
  hash: string;
  /** Sender address */
  from: string;
  /** Recipient address */
  to: string;
  /** Amount */
  amount: string;
  /** Fee */
  fee: string;
  /** Transaction memo */
  memo?: string;
  /** Block height */
  blockHeight?: number;
  /** Transaction status */
  status: TransactionStatus;
  /** Timestamp */
  timestamp: string;
  /** Nonce */
  nonce: number;
}

export type TransactionStatus = 'pending' | 'confirmed' | 'failed' | 'rejected';
export type TransactionHash = string;

/**
 * Privacy transaction types
 */
export interface StealthKeys {
  /** View key pair for scanning transactions */
  viewKeypair: KeyPair;
  /** Spend key pair for spending funds */
  spendKeypair: KeyPair;
}

export interface KeyPair {
  /** Public key */
  public: string;
  /** Secret key */
  secret: string;
}

export interface StealthAccount {
  /** Stealth address */
  address: string;
  /** View key (hex encoded) */
  viewKey: string;
  /** Spend public key */
  spendPublicKey: string;
  /** Complete key pairs (only for owned accounts) */
  keys?: StealthKeys;
}

export type PrivacyLevel = 'stealth' | 'encrypted';

export interface PrivateTransactionRequest {
  /** Sender stealth keys */
  senderKeys: StealthKeys;
  /** Recipient view key */
  recipientViewKey: string;
  /** Amount to send */
  amount: string;
  /** Transaction fee */
  fee: string;
  /** Encrypted memo */
  memo?: string;
  /** Privacy level */
  privacyLevel: PrivacyLevel;
  /** Nonce */
  nonce: number;
}

export interface PrivateTransaction {
  /** Transaction ID */
  txId: string;
  /** Decrypted amount */
  amount: string;
  /** Decrypted memo */
  memo?: string;
  /** Sender address (if visible) */
  sender?: string;
  /** Timestamp */
  timestamp: string;
  /** Fee */
  fee: string;
}

export interface BlockRange {
  /** Start block number */
  fromBlock: number;
  /** End block number */
  toBlock: number;
}

/**
 * Staking types
 */
export interface Validator {
  /** Validator address */
  address: string;
  /** Validator name */
  name: string;
  /** Voting power */
  votingPower: string;
  /** Commission rate */
  commission: string;
  /** Status */
  status: ValidatorStatus;
  /** Total delegated amount */
  totalDelegated: string;
  /** Number of delegators */
  delegatorCount: number;
}

export type ValidatorStatus = 'active' | 'inactive' | 'jailed';

export interface DelegationRequest {
  /** Validator address */
  validatorAddress: string;
  /** Amount to delegate */
  amount: string;
  /** Transaction fee */
  fee: string;
}

export interface Delegation {
  /** Validator address */
  validatorAddress: string;
  /** Delegated amount */
  amount: string;
  /** Accumulated rewards */
  rewards: string;
  /** Delegation timestamp */
  timestamp: string;
}

export interface StakingRewards {
  /** Total accumulated rewards */
  total: string;
  /** Available rewards to claim */
  available: string;
  /** Pending rewards */
  pending: string;
  /** Last claim timestamp */
  lastClaim?: string;
}

/**
 * Governance types
 */
export interface Proposal {
  /** Proposal ID */
  id: string;
  /** Proposal title */
  title: string;
  /** Proposal description */
  description: string;
  /** Proposer address */
  proposer: string;
  /** Proposal status */
  status: ProposalStatus;
  /** Voting start time */
  votingStartTime: string;
  /** Voting end time */
  votingEndTime: string;
  /** Vote tallies */
  tally: VoteTally;
}

export type ProposalStatus = 'voting' | 'passed' | 'rejected' | 'executed' | 'failed';

export interface VoteTally {
  /** Yes votes */
  yes: string;
  /** No votes */
  no: string;
  /** Abstain votes */
  abstain: string;
  /** No with veto votes */
  noWithVeto: string;
}

export type VoteOption = 'yes' | 'no' | 'abstain' | 'no_with_veto';

export interface VoteRequest {
  /** Proposal ID */
  proposalId: string;
  /** Vote option */
  option: VoteOption;
  /** Transaction fee */
  fee: string;
}

/**
 * Network and blockchain types
 */
export interface NetworkStatus {
  /** Current block height */
  blockHeight: number;
  /** Network ID */
  networkId: string;
  /** Consensus version */
  consensusVersion: string;
  /** Number of connected peers */
  peerCount: number;
  /** Sync status */
  syncing: boolean;
  /** Latest block time */
  latestBlockTime: string;
}

export interface Block {
  /** Block height */
  height: number;
  /** Block hash */
  hash: string;
  /** Previous block hash */
  previousHash: string;
  /** Block timestamp */
  timestamp: string;
  /** Number of transactions */
  transactionCount: number;
  /** Block proposer */
  proposer: string;
  /** Transactions in block */
  transactions?: Transaction[];
}

/**
 * Fee estimation types
 */
export interface Fee {
  /** Estimated fee amount */
  amount: string;
  /** Gas limit */
  gasLimit?: number;
  /** Gas price */
  gasPrice?: string;
}

/**
 * Error types
 */
export interface ChertErrorDetails {
  /** Error code */
  code: string;
  /** Error message */
  message: string;
  /** Additional error data */
  data?: any;
}

/**
 * API response types
 */
export interface ApiResponse<T = any> {
  /** Response data */
  data: T;
  /** Success status */
  success: boolean;
  /** Error details if unsuccessful */
  error?: ChertErrorDetails;
}

/**
 * JSON-RPC types
 */
export interface JsonRpcRequest {
  /** JSON-RPC version */
  jsonrpc: '2.0';
  /** Method name */
  method: string;
  /** Parameters */
  params: any;
  /** Request ID */
  id: number | string;
}

export interface JsonRpcResponse<T = any> {
  /** JSON-RPC version */
  jsonrpc: '2.0';
  /** Result data */
  result?: T;
  /** Error information */
  error?: {
    code: number;
    message: string;
    data?: any;
  };
  /** Request ID */
  id: number | string;
}

/**
 * Utility types
 */
export type HexString = string;
export type Address = string;
export type Amount = string;
export type Timestamp = string;