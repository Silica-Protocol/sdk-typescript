/**
 * Privacy transactions example
 * 
 * This example demonstrates privacy features:
 * - Creating stealth accounts
 * - Sending private transactions
 * - Scanning for private transactions
 * - Managing private balances
 */

import { ChertClient, createClient, isChertError } from '../src';

async function privacyTransactionsExample() {
  console.log('🔒 Starting privacy transactions example...\n');

  try {
    // Create a client connected to testnet
    const client = createClient('https://testnet.chert.com', 'testnet');

    // Check network status
    console.log('📡 Checking network status...');
    const networkStatus = await client.getNetworkStatus();
    console.log(`✅ Connected to network: Block ${networkStatus.blockHeight}\n`);

    // Create stealth accounts for sender and recipient
    console.log('👻 Creating stealth accounts...');
    const senderStealth = await client.privacy.createStealthAccount();
    const recipientStealth = await client.privacy.createStealthAccount();
    
    console.log(`✅ Sender stealth address: ${senderStealth.address}`);
    console.log(`✅ Recipient stealth address: ${recipientStealth.address}`);
    console.log(`🔑 Sender view key: ${senderStealth.viewKey}`);
    console.log(`🔑 Recipient view key: ${recipientStealth.viewKey}\n`);

    // Example: Import existing stealth account
    console.log('📥 Example: Re-importing stealth account...');
    const reimportedAccount = await client.privacy.importStealthAccount(senderStealth.keys!);
    console.log(`✅ Re-imported stealth account: ${reimportedAccount.address}\n`);

    // Check private balance
    console.log('💰 Checking private balance...');
    try {
      const privateBalance = await client.privacy.getPrivateBalance(senderStealth.keys!);
      console.log(`✅ Private balance: ${privateBalance.available} CHERT\n`);
    } catch (error) {
      console.log('ℹ️  No private balance found (new stealth account)\n');
    }

    // Example: Send stealth transaction (visible amount)
    console.log('👻 Example: Sending stealth transaction...');
    try {
      const stealthTxHash = await client.privacy.sendPrivateTransaction({
        senderKeys: senderStealth.keys!,
        recipientViewKey: recipientStealth.viewKey,
        amount: '50.0',
        fee: '0.1',
        memo: 'Stealth payment - amount visible',
        privacyLevel: 'stealth',
        nonce: 1
      });
      
      console.log(`✅ Stealth transaction sent: ${stealthTxHash}\n`);
      
    } catch (error) {
      if (isChertError(error)) {
        console.log(`ℹ️  Stealth transaction failed (expected): ${error.message}\n`);
      }
    }

    // Example: Send encrypted transaction (hidden amount)
    console.log('🔐 Example: Sending encrypted transaction...');
    try {
      const encryptedTxHash = await client.privacy.sendPrivateTransaction({
        senderKeys: senderStealth.keys!,
        recipientViewKey: recipientStealth.viewKey,
        amount: '25.5',
        fee: '0.1',
        memo: 'Encrypted payment - amount hidden',
        privacyLevel: 'encrypted',
        nonce: 2
      });
      
      console.log(`✅ Encrypted transaction sent: ${encryptedTxHash}\n`);
      
    } catch (error) {
      if (isChertError(error)) {
        console.log(`ℹ️  Encrypted transaction failed (expected): ${error.message}\n`);
      }
    }

    // Scan for private transactions
    console.log('🔍 Scanning for private transactions...');
    try {
      const privateTransactions = await client.privacy.scanForTransactions(
        recipientStealth.keys!,
        { fromBlock: Math.max(0, networkStatus.blockHeight - 1000), toBlock: networkStatus.blockHeight }
      );
      
      console.log(`✅ Found ${privateTransactions.length} private transactions`);
      
      if (privateTransactions.length > 0) {
        console.log('Private transactions:');
        privateTransactions.forEach((tx, index) => {
          console.log(`  ${index + 1}. ${tx.txId.substring(0, 16)}... - ${tx.amount} CHERT`);
          if (tx.memo) {
            console.log(`     Memo: ${tx.memo}`);
          }
        });
      }
      console.log();
      
    } catch (error) {
      if (isChertError(error)) {
        console.log(`ℹ️  Scan failed: ${error.message}\n`);
      }
    }

    // Export view key for sharing
    console.log('📤 Exporting view key...');
    try {
      const exportedViewKey = await client.privacy.exportViewKey(senderStealth.keys!);
      console.log(`✅ Exported view key: ${exportedViewKey.viewKey}`);
      console.log(`✅ Address: ${exportedViewKey.address}\n`);
    } catch (error) {
      if (isChertError(error)) {
        console.log(`ℹ️  Export failed: ${error.message}\n`);
      }
    }

    // Demonstrate key management best practices
    console.log('🔐 Privacy key management best practices:');
    console.log('  ✅ Store stealth keys securely');
    console.log('  ✅ Use view keys for read-only access');
    console.log('  ✅ Keep spend keys private');
    console.log('  ✅ Use encrypted privacy level for maximum privacy');
    console.log('  ✅ Regularly scan for new transactions');
    console.log('  ❌ Never share spend private keys');
    console.log('  ❌ Never log or expose sensitive key material\n');

    // Demonstrate privacy levels
    console.log('🔒 Privacy levels explained:');
    console.log('  👻 Stealth: Hides recipient, amount visible');
    console.log('  🔐 Encrypted: Hides recipient and amount');
    console.log('  🔍 View keys: Allow scanning without spending ability');
    console.log('  💰 Spend keys: Required for creating transactions\n');

    console.log('✅ Privacy transactions example completed successfully!');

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
  privacyTransactionsExample().catch(console.error);
}

export { privacyTransactionsExample };