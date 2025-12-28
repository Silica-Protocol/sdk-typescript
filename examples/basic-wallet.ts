/**
 * Basic wallet operations example
 * 
 * This example demonstrates the fundamental wallet operations:
 * - Creating accounts
 * - Checking balances
 * - Sending transactions
 * - Getting transaction history
 */

import { ChertClient, createClient, isChertError } from '../src';

async function basicWalletExample() {
  console.log('🚀 Starting basic wallet example...\n');

  try {
    // Create a client connected to testnet
    const client = createClient('https://testnet.chert.com', 'testnet');

    // Check network status
    console.log('📡 Checking network status...');
    const networkStatus = await client.getNetworkStatus();
    console.log(`✅ Connected to network: Block ${networkStatus.blockHeight}, ${networkStatus.peerCount} peers\n`);

    // Create a new account
    console.log('👤 Creating new account...');
    const account = await client.wallet.createAccount();
    console.log(`✅ Account created: ${account.address}`);
    console.log(`🔑 Public key: ${account.publicKey}`);
    console.log(`🔐 Private key: ${account.privateKey?.substring(0, 10)}...\n`);

    // Generate and use mnemonic for account recovery
    console.log('📝 Generating mnemonic for account recovery...');
    const mnemonic = client.wallet.generateMnemonic();
    console.log(`✅ Mnemonic: ${mnemonic}`);
    
    const recoveredAccount = await client.wallet.createAccountFromMnemonic(mnemonic, 0);
    console.log(`✅ Recovered account: ${recoveredAccount.address}\n`);

    // Check account balance
    console.log('💰 Checking account balance...');
    try {
      const balance = await client.wallet.getBalance(account.address);
      console.log(`✅ Balance: ${balance.available} CHERT (${balance.pending} pending)\n`);
    } catch (error) {
      console.log('ℹ️  Account not found on network (new account)\n');
    }

    // Example: Import account from private key
    console.log('📥 Example: Importing account from private key...');
    try {
      const importedAccount = await client.wallet.importAccount(account.privateKey!);
      console.log(`✅ Imported account: ${importedAccount.address}\n`);
    } catch (error) {
      if (isChertError(error)) {
        console.log(`❌ Import failed: ${error.message}\n`);
      }
    }

    // Estimate transaction fee
    console.log('💸 Estimating transaction fee...');
    try {
      const fee = await client.wallet.estimateFee({
        to: 'chert_1example123456789',
        amount: '10.0',
        fee: '0.1'
      });
      console.log(`✅ Estimated fee: ${fee.amount} CHERT\n`);
    } catch (error) {
      console.log('ℹ️  Could not estimate fee (likely insufficient balance)\n');
    }

    // Example transaction (will fail without funds)
    console.log('💳 Example: Sending transaction...');
    try {
      const txHash = await client.wallet.sendTransaction({
        to: recoveredAccount.address,
        amount: '1.0',
        fee: '0.1',
        memo: 'Test transaction from SDK example'
      }, account);
      
      console.log(`✅ Transaction sent: ${txHash}`);
      
      // Wait for confirmation
      console.log('⏳ Waiting for transaction confirmation...');
      const confirmedTx = await client.waitForTransaction(txHash, 30000);
      console.log(`✅ Transaction confirmed: ${confirmedTx.status}\n`);
      
    } catch (error) {
      if (isChertError(error)) {
        console.log(`ℹ️  Transaction failed (expected): ${error.message}\n`);
      }
    }

    // Get transaction history
    console.log('📜 Getting transaction history...');
    try {
      const history = await client.wallet.getTransactionHistory(account.address, 10);
      console.log(`✅ Found ${history.length} transactions`);
      
      if (history.length > 0) {
        console.log('Recent transactions:');
        history.slice(0, 3).forEach((tx, index) => {
          console.log(`  ${index + 1}. ${tx.hash.substring(0, 16)}... - ${tx.amount} CHERT`);
        });
      }
      console.log();
    } catch (error) {
      console.log('ℹ️  No transaction history found\n');
    }

    // Get account nonce
    console.log('🔢 Getting next nonce...');
    try {
      const nonce = await client.wallet.getNextNonce(account.address);
      console.log(`✅ Next nonce: ${nonce}\n`);
    } catch (error) {
      console.log('ℹ️  Could not get nonce (account may not exist on chain)\n');
    }

    console.log('✅ Basic wallet example completed successfully!');

  } catch (error) {
    console.error('❌ Example failed:', error);
    
    if (isChertError(error)) {
      console.error('Error code:', error.code);
      console.error('Error details:', error.details);
    }
  }
}

// Run the example
if (require.main === module) {
  basicWalletExample().catch(console.error);
}

export { basicWalletExample };