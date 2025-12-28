# Chert TypeScript SDK

Official TypeScript SDK for interacting with the Chert blockchain. Provides a comprehensive, type-safe interface for wallet operations, privacy transactions, staking, and governance.

## Features

- 🔐 **Secure by Design** - Built with security-first principles
- 🔒 **Privacy-First** - Full support for stealth addresses and encrypted transactions
- 📦 **TypeScript Native** - Complete type definitions and IntelliSense support
- 🚀 **High Performance** - Optimized for speed and efficiency
- 🛡️ **Error Handling** - Comprehensive error handling with detailed messages
- 📚 **Self-Documenting** - Extensive JSDoc documentation
- 🧪 **Thoroughly Tested** - Comprehensive test coverage

## Installation

```bash
npm install @chert/sdk
```

## Quick Start

```typescript
import { ChertClient } from '@chert/sdk';

// Create a client
const client = new ChertClient({
  endpoint: 'https://mainnet.chert.com',
  network: 'mainnet'
});

// Create a wallet
const account = await client.wallet.createAccount();
console.log('New address:', account.address);

// Check balance
const balance = await client.wallet.getBalance(account.address);
console.log('Balance:', balance.available);

// Send a transaction
const txHash = await client.wallet.sendTransaction({
  to: 'chert_1recipient...',
  amount: '100.0',
  fee: '0.1'
}, account);

console.log('Transaction sent:', txHash);
```

## Core Features

### 💰 Wallet Operations

```typescript
// Create a new account
const account = await client.wallet.createAccount();

// Import from private key
const imported = await client.wallet.importAccount('your_private_key');

// Create from mnemonic
const mnemonic = client.wallet.generateMnemonic();
const recovered = await client.wallet.createAccountFromMnemonic(mnemonic);

// Send transactions
const txHash = await client.wallet.sendTransaction({
  to: 'chert_1recipient...',
  amount: '100.0',
  fee: '0.1',
  memo: 'Payment for services'
}, account);

// Get transaction history
const history = await client.wallet.getTransactionHistory(account.address);
```

### 🔒 Privacy Features

```typescript
// Create stealth account
const stealthAccount = await client.privacy.createStealthAccount();

// Send private transaction
const privateTxHash = await client.privacy.sendPrivateTransaction({
  senderKeys: stealthAccount.keys!,
  recipientViewKey: 'recipient_view_key',
  amount: '50.0',
  fee: '0.1',
  memo: 'Private payment',
  privacyLevel: 'encrypted',
  nonce: 1
});

// Scan for private transactions
const privateTransactions = await client.privacy.scanForTransactions(
  stealthAccount.keys!,
  { fromBlock: 1000, toBlock: 2000 }
);

// Get private balance
const privateBalance = await client.privacy.getPrivateBalance(stealthAccount.keys!);
```

### 🏦 Staking Operations

```typescript
// Get list of validators
const validators = await client.staking.getValidators();

// Delegate to a validator
const delegateTxHash = await client.staking.delegate({
  validatorAddress: 'chert_validator_123...',
  amount: '1000.0',
  fee: '0.1'
}, account);

// Check staking rewards
const rewards = await client.staking.getRewards(account.address);

// Claim rewards
const claimTxHash = await client.staking.claimRewards(
  'chert_validator_123...',
  '0.1',
  account
);
```

### 🗳️ Governance Participation

```typescript
// Get active proposals
const proposals = await client.governance.getProposals('voting');

// Vote on a proposal
const voteTxHash = await client.governance.vote({
  proposalId: 'prop_123',
  option: 'yes',
  fee: '0.1'
}, account);

// Create a proposal
const proposalTxHash = await client.governance.createProposal(
  'Increase block size',
  'Detailed proposal description...',
  '10000.0', // deposit
  '1.0',     // fee
  account
);
```

## Configuration

### Client Configuration

```typescript
const client = new ChertClient({
  endpoint: 'https://mainnet.chert.com',
  network: 'mainnet',
  timeout: 30000,           // Request timeout in ms
  apiKey: 'your_api_key',   // Optional API key
  headers: {                // Custom headers
    'X-Custom-Header': 'value'
  }
});
```

### Network Options

- **mainnet** - Production Chert network
- **testnet** - Test network for development
- **devnet** - Local development network

### Error Handling

```typescript
import { isChertError, ChertError } from '@chert/sdk';

try {
  await client.wallet.sendTransaction(...);
} catch (error) {
  if (isChertError(error)) {
    console.log('Error code:', error.code);
    console.log('Error message:', error.message);
    console.log('Error details:', error.details);
  }
}
```

## Advanced Usage

### Custom HTTP Client

```typescript
import { HttpClient } from '@chert/sdk';

const httpClient = new HttpClient({
  endpoint: 'https://custom-node.chert.com',
  network: 'mainnet',
  timeout: 60000
});

// Make custom API calls
const customData = await httpClient.request('GET', '/custom/endpoint');
const rpcResult = await httpClient.rpc('custom_method', { param: 'value' });
```

### Transaction Waiting

```typescript
// Send transaction and wait for confirmation
const txHash = await client.wallet.sendTransaction(...);
const confirmedTx = await client.waitForTransaction(txHash);

console.log('Transaction confirmed:', confirmedTx.status);
```

### Batch Operations

```typescript
// Get multiple accounts in parallel
const addresses = ['chert_1abc...', 'chert_1def...', 'chert_1ghi...'];
const balances = await Promise.all(
  addresses.map(addr => client.wallet.getBalance(addr))
);
```

## Security Best Practices

### Key Management

```typescript
// ✅ Generate secure mnemonics
const mnemonic = client.wallet.generateMnemonic();

// ✅ Validate mnemonics before use
if (client.wallet.validateMnemonic(mnemonic)) {
  const account = await client.wallet.createAccountFromMnemonic(mnemonic);
}

// ❌ Never log or expose private keys
console.log('Private key:', account.privateKey); // DON'T DO THIS
```

### Input Validation

All user inputs are automatically validated by the SDK:

```typescript
// These will throw ValidationError if invalid
await client.wallet.sendTransaction({
  to: 'invalid_address',     // ValidationError
  amount: '-100',           // ValidationError  
  fee: 'not_a_number'       // ValidationError
}, account);
```

### Network Security

```typescript
// ✅ Always use HTTPS endpoints
const client = new ChertClient({
  endpoint: 'https://mainnet.chert.com', // Secure
  network: 'mainnet'
});

// ❌ Never use HTTP in production
const insecureClient = new ChertClient({
  endpoint: 'http://mainnet.chert.com', // Insecure
  network: 'mainnet'
});
```

## API Reference

### ChertClient

Main client class providing access to all blockchain operations.

- `wallet: WalletManager` - Wallet and transaction operations
- `privacy: PrivacyManager` - Privacy and stealth address features  
- `staking: StakingManager` - Validator staking operations
- `governance: GovernanceManager` - Governance and voting features

### Error Types

- `ChertError` - Base error class for all SDK errors
- `NetworkError` - Network and connectivity errors
- `ValidationError` - Input validation errors
- `CryptographicError` - Cryptographic operation errors
- `InsufficientFundsError` - Transaction funding errors
- `TransactionError` - Transaction processing errors
- `AccountError` - Account-related errors
- `PrivacyError` - Privacy operation errors
- `StakingError` - Staking operation errors
- `GovernanceError` - Governance operation errors

## Examples

See the [examples directory](./examples/) for complete working examples:

- [Basic Wallet Operations](./examples/basic-wallet.ts)
- [Privacy Transactions](./examples/privacy-transactions.ts)
- [Staking Guide](./examples/staking-guide.ts)
- [Governance Participation](./examples/governance-participation.ts)

## Development

### Building

```bash
npm install
npm run build
```

### Testing

```bash
npm test
npm run test:coverage
```

### Linting

```bash
npm run lint
npm run lint:fix
```

## Contributing

We welcome contributions! Please see our [Contributing Guide](../../CONTRIBUTING.md) for details.

## License

MIT License - see [LICENSE](../../LICENSE) for details.

## Support

- 📖 [Documentation](https://docs.chert.com)
- 💬 [Discord Community](https://discord.gg/chert)
- 🐛 [GitHub Issues](https://github.com/Dedme/chert/issues)
- 📧 [Support Email](mailto:support@chert.com)