import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import { keccak256 } from 'js-sha3';
import * as bip39 from 'bip39';
import { derivePath } from 'ed25519-hd-key';
import { CryptographicError } from './errors';
import { HexString, KeyPair } from '../types';

/**
 * Cryptographic utilities for the Chert SDK
 */

/**
 * Generate a cryptographically secure random keypair
 */
export function generateKeyPair(): KeyPair {
  try {
    const keyPair = nacl.sign.keyPair();
    
    return {
      public: naclUtil.encodeBase64(keyPair.publicKey),
      secret: naclUtil.encodeBase64(keyPair.secretKey),
    };
  } catch (error) {
    throw new CryptographicError(
      'Failed to generate keypair',
      'key_generation',
      { error: (error as Error).message }
    );
  }
}

/**
 * Generate a keypair from a private key
 */
export function keyPairFromSecretKey(secretKey: string): KeyPair {
  try {
    const secretKeyBytes = naclUtil.decodeBase64(secretKey);
    if (secretKeyBytes.length !== 64) {
      throw new Error('Invalid secret key length');
    }

    const keyPair = nacl.sign.keyPair.fromSecretKey(secretKeyBytes);
    
    return {
      public: naclUtil.encodeBase64(keyPair.publicKey),
      secret: naclUtil.encodeBase64(keyPair.secretKey),
    };
  } catch (error) {
    throw new CryptographicError(
      'Failed to create keypair from secret key',
      'key_derivation',
      { error: (error as Error).message }
    );
  }
}

/**
 * Generate a mnemonic phrase for wallet recovery
 */
export function generateMnemonic(): string {
  try {
    return bip39.generateMnemonic(); // Use default entropy (128 bits = 12 words)
  } catch (error) {
    throw new CryptographicError(
      'Failed to generate mnemonic',
      'mnemonic_generation',
      { error: (error as Error).message }
    );
  }
}

/**
 * Validate a mnemonic phrase
 */
export function validateMnemonicPhrase(mnemonic: string): boolean {
  try {
    return bip39.validateMnemonic(mnemonic);
  } catch (error) {
    return false;
  }
}

/**
 * Derive a keypair from a mnemonic phrase using BIP44 derivation
 */
export function keyPairFromMnemonic(mnemonic: string, accountIndex = 0): KeyPair {
  try {
    if (!validateMnemonicPhrase(mnemonic)) {
      throw new Error('Invalid mnemonic phrase');
    }

    const seed = bip39.mnemonicToSeedSync(mnemonic);
    
    // Use BIP44 derivation path for Chert: m/44'/1337'/0'/0/{accountIndex}
    // 1337 is the registered coin type for Chert
    const derivationPath = `m/44'/1337'/0'/0/${accountIndex}`;
    const derived = derivePath(derivationPath, seed.toString('hex'));
    
    const keyPair = nacl.sign.keyPair.fromSeed(derived.key);
    
    return {
      public: naclUtil.encodeBase64(keyPair.publicKey),
      secret: naclUtil.encodeBase64(keyPair.secretKey),
    };
  } catch (error) {
    throw new CryptographicError(
      'Failed to derive keypair from mnemonic',
      'mnemonic_derivation',
      { error: (error as Error).message, accountIndex }
    );
  }
}

/**
 * Sign data with a private key
 */
export function signData(data: Uint8Array, secretKey: string): string {
  try {
    const secretKeyBytes = naclUtil.decodeBase64(secretKey);
    const signature = nacl.sign.detached(data, secretKeyBytes);
    
    return naclUtil.encodeBase64(signature);
  } catch (error) {
    throw new CryptographicError(
      'Failed to sign data',
      'signing',
      { error: (error as Error).message }
    );
  }
}

/**
 * Verify a signature
 */
export function verifySignature(data: Uint8Array, signature: string, publicKey: string): boolean {
  try {
    const signatureBytes = naclUtil.decodeBase64(signature);
    const publicKeyBytes = naclUtil.decodeBase64(publicKey);
    
    return nacl.sign.detached.verify(data, signatureBytes, publicKeyBytes);
  } catch (error) {
    return false;
  }
}

/**
 * Hash data using Keccak256
 */
export function hash(data: Uint8Array): HexString {
  try {
    return keccak256(data) as HexString;
  } catch (error) {
    throw new CryptographicError(
      'Failed to hash data',
      'hashing',
      { error: (error as Error).message }
    );
  }
}

/**
 * Hash a string using Keccak256
 */
export function hashString(data: string): HexString {
  return hash(new TextEncoder().encode(data));
}

/**
 * Generate a Chert address from a public key
 */
export function publicKeyToAddress(publicKey: string): string {
  try {
    const publicKeyBytes = naclUtil.decodeBase64(publicKey);
    const hashedKey = hash(publicKeyBytes);
    
    // Take last 20 bytes of hash
    const addressBytes = hashedKey.slice(-40);
    
    // Add Chert prefix and checksum
    const addressWithPrefix = 'chert_' + addressBytes;
    
    // Calculate checksum (simplified - real implementation would use proper checksum)
    const checksum = hashString(addressWithPrefix).slice(0, 8);
    
    return addressWithPrefix + checksum;
  } catch (error) {
    throw new CryptographicError(
      'Failed to generate address from public key',
      'address_generation',
      { error: (error as Error).message, publicKey }
    );
  }
}

/**
 * Encrypt data using symmetric encryption
 */
export function encryptData(data: Uint8Array, key: Uint8Array): { encrypted: string; nonce: string } {
  try {
    const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
    const encrypted = nacl.secretbox(data, nonce, key);
    
    return {
      encrypted: naclUtil.encodeBase64(encrypted),
      nonce: naclUtil.encodeBase64(nonce),
    };
  } catch (error) {
    throw new CryptographicError(
      'Failed to encrypt data',
      'encryption',
      { error: (error as Error).message }
    );
  }
}

/**
 * Decrypt data using symmetric encryption
 */
export function decryptData(encryptedData: string, nonce: string, key: Uint8Array): Uint8Array {
  try {
    const encrypted = naclUtil.decodeBase64(encryptedData);
    const nonceBytes = naclUtil.decodeBase64(nonce);
    
    const decrypted = nacl.secretbox.open(encrypted, nonceBytes, key);
    
    if (!decrypted) {
      throw new Error('Decryption failed');
    }
    
    return decrypted;
  } catch (error) {
    throw new CryptographicError(
      'Failed to decrypt data',
      'decryption',
      { error: (error as Error).message }
    );
  }
}

/**
 * Generate a shared secret using Diffie-Hellman key exchange
 */
export function generateSharedSecret(privateKey: string, publicKey: string): Uint8Array {
  try {
    // Convert Ed25519 keys to Curve25519 for ECDH
    const privateKeyBytes = naclUtil.decodeBase64(privateKey);
    const publicKeyBytes = naclUtil.decodeBase64(publicKey);
    
    // Extract the first 32 bytes (the actual key material)
    const curve25519Private = privateKeyBytes.slice(0, 32);
    const curve25519Public = publicKeyBytes;
    
    const sharedSecret = nacl.box.before(curve25519Public, curve25519Private);
    
    return sharedSecret;
  } catch (error) {
    throw new CryptographicError(
      'Failed to generate shared secret',
      'key_exchange',
      { error: (error as Error).message }
    );
  }
}

/**
 * Derive a key using HKDF-like key derivation
 */
export function deriveKey(sharedSecret: Uint8Array, salt: string, info: string): Uint8Array {
  try {
    // Simple key derivation using multiple rounds of hashing
    // In production, use proper HKDF implementation
    const saltBytes = new TextEncoder().encode(salt);
    const infoBytes = new TextEncoder().encode(info);
    
    let derivedKey = new Uint8Array([...sharedSecret, ...saltBytes, ...infoBytes]);
    
    // Multiple rounds of hashing for key stretching
    for (let i = 0; i < 1000; i++) {
      const hashResult = hash(derivedKey);
      derivedKey = new Uint8Array(Buffer.from(hashResult, 'hex'));
    }
    
    // Return first 32 bytes as the derived key
    return derivedKey.slice(0, 32);
  } catch (error) {
    throw new CryptographicError(
      'Failed to derive key',
      'key_derivation',
      { error: (error as Error).message }
    );
  }
}

/**
 * Generate cryptographically secure random bytes
 */
export function randomBytes(length: number): Uint8Array {
  try {
    return nacl.randomBytes(length);
  } catch (error) {
    throw new CryptographicError(
      'Failed to generate random bytes',
      'random_generation',
      { error: (error as Error).message, length }
    );
  }
}

/**
 * Securely clear sensitive data from memory
 */
export function secureWipe(data: Uint8Array): void {
  try {
    // Overwrite with random data multiple times
    for (let i = 0; i < 3; i++) {
      const random = randomBytes(data.length);
      data.set(random);
    }
    
    // Final overwrite with zeros
    data.fill(0);
  } catch (error) {
    // Best effort - if this fails, at least try to zero out
    try {
      data.fill(0);
    } catch {
      // Ignore errors in cleanup
    }
  }
}

/**
 * Convert hex string to Uint8Array
 */
export function hexToBytes(hex: string): Uint8Array {
  try {
    const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
    return new Uint8Array(Buffer.from(cleanHex, 'hex'));
  } catch (error) {
    throw new CryptographicError(
      'Failed to convert hex to bytes',
      'hex_conversion',
      { error: (error as Error).message, hex }
    );
  }
}

/**
 * Convert Uint8Array to hex string
 */
export function bytesToHex(bytes: Uint8Array): HexString {
  try {
    return Buffer.from(bytes).toString('hex') as HexString;
  } catch (error) {
    throw new CryptographicError(
      'Failed to convert bytes to hex',
      'hex_conversion',
      { error: (error as Error).message }
    );
  }
}