/**
 * @jest-environment node
 */

import {
  validateAddress,
  validateAmount,
  validateHexString,
  validatePrivateKey,
  validatePublicKey,
  validateTransactionHash,
  validateNonce,
  validateBlockHeight,
  validateMemo,
  validateNetwork,
  validateUrl,
  sanitizeInput,
  validateSearchQuery,
} from '../src/utils/validation';
import { ValidationError } from '../src/utils/errors';

describe('Validation utilities', () => {
  describe('validateAddress', () => {
    it('should validate correct Chert addresses', () => {
      const validAddress = 'chert_1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
      expect(validateAddress(validAddress)).toBe(validAddress);
    });

    it('should reject invalid addresses', () => {
      expect(() => validateAddress('')).toThrow(ValidationError);
      expect(() => validateAddress('invalid')).toThrow(ValidationError);
      expect(() => validateAddress('bitcoin_123')).toThrow(ValidationError);
      expect(() => validateAddress('chert_')).toThrow(ValidationError);
      expect(() => validateAddress('chert_0OIL')).toThrow(ValidationError); // Invalid base58
    });

    it('should reject non-string inputs', () => {
      expect(() => validateAddress(null as any)).toThrow(ValidationError);
      expect(() => validateAddress(undefined as any)).toThrow(ValidationError);
      expect(() => validateAddress(123 as any)).toThrow(ValidationError);
    });
  });

  describe('validateAmount', () => {
    it('should validate correct amounts', () => {
      expect(validateAmount('100')).toBe('100');
      expect(validateAmount('100.5')).toBe('100.5');
      expect(validateAmount('0.000001')).toBe('0.000001');
      expect(validateAmount(100)).toBe('100');
      expect(validateAmount(100.5)).toBe('100.5');
    });

    it('should reject invalid amounts', () => {
      expect(() => validateAmount('')).toThrow(ValidationError);
      expect(() => validateAmount('0')).toThrow(ValidationError);
      expect(() => validateAmount('-100')).toThrow(ValidationError);
      expect(() => validateAmount('abc')).toThrow(ValidationError);
      expect(() => validateAmount('100.123456789012345678901')).toThrow(ValidationError);
    });

    it('should reject non-numeric inputs', () => {
      expect(() => validateAmount(null as any)).toThrow(ValidationError);
      expect(() => validateAmount(undefined as any)).toThrow(ValidationError);
    });
  });

  describe('validateHexString', () => {
    it('should validate correct hex strings', () => {
      expect(validateHexString('1234abcd')).toBe('1234abcd');
      expect(validateHexString('0x1234abcd')).toBe('1234abcd');
      expect(validateHexString('ABCDEF1234567890')).toBe('ABCDEF1234567890');
    });

    it('should validate hex string with expected length', () => {
      expect(validateHexString('1234', 4)).toBe('1234');
      expect(() => validateHexString('1234', 6)).toThrow(ValidationError);
    });

    it('should reject invalid hex strings', () => {
      expect(() => validateHexString('')).toThrow(ValidationError);
      expect(() => validateHexString('123')).toThrow(ValidationError); // Odd length
      expect(() => validateHexString('123g')).toThrow(ValidationError); // Invalid character
    });
  });

  describe('validatePrivateKey', () => {
    it('should validate correct private keys', () => {
      const validKey = '1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
      expect(validatePrivateKey(validKey)).toBe(validKey);
    });

    it('should reject invalid private keys', () => {
      expect(() => validatePrivateKey('too_short')).toThrow(ValidationError);
      expect(() => validatePrivateKey('1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdefg')).toThrow(ValidationError);
    });
  });

  describe('validateNonce', () => {
    it('should validate correct nonces', () => {
      expect(validateNonce(0)).toBe(0);
      expect(validateNonce(123)).toBe(123);
      expect(validateNonce(Number.MAX_SAFE_INTEGER)).toBe(Number.MAX_SAFE_INTEGER);
    });

    it('should reject invalid nonces', () => {
      expect(() => validateNonce(-1)).toThrow(ValidationError);
      expect(() => validateNonce(1.5)).toThrow(ValidationError);
      expect(() => validateNonce(Number.MAX_SAFE_INTEGER + 1)).toThrow(ValidationError);
      expect(() => validateNonce('123' as any)).toThrow(ValidationError);
    });
  });

  describe('validateMemo', () => {
    it('should validate correct memos', () => {
      expect(validateMemo('Hello world')).toBe('Hello world');
      expect(validateMemo('')).toBe('');
      expect(validateMemo('Unicode: 🚀💰🔒')).toBe('Unicode: 🚀💰🔒');
    });

    it('should reject invalid memos', () => {
      const longMemo = 'x'.repeat(1025);
      expect(() => validateMemo(longMemo)).toThrow(ValidationError);
      expect(() => validateMemo('Control\x00character')).toThrow(ValidationError);
      expect(() => validateMemo(123 as any)).toThrow(ValidationError);
    });
  });

  describe('validateNetwork', () => {
    it('should validate correct networks', () => {
      expect(validateNetwork('mainnet')).toBe('mainnet');
      expect(validateNetwork('testnet')).toBe('testnet');
      expect(validateNetwork('devnet')).toBe('devnet');
    });

    it('should reject invalid networks', () => {
      expect(() => validateNetwork('invalid')).toThrow(ValidationError);
      expect(() => validateNetwork('')).toThrow(ValidationError);
      expect(() => validateNetwork(null as any)).toThrow(ValidationError);
    });
  });

  describe('validateUrl', () => {
    it('should validate correct URLs', () => {
      expect(validateUrl('https://example.com')).toBe('https://example.com');
      expect(validateUrl('http://localhost:8080')).toBe('http://localhost:8080');
      expect(validateUrl('https://api.chert.com/v1')).toBe('https://api.chert.com/v1');
    });

    it('should reject invalid URLs', () => {
      expect(() => validateUrl('invalid-url')).toThrow(ValidationError);
      expect(() => validateUrl('ftp://example.com')).toThrow(ValidationError);
      expect(() => validateUrl('')).toThrow(ValidationError);
    });
  });

  describe('sanitizeInput', () => {
    it('should sanitize dangerous characters', () => {
      expect(sanitizeInput('  hello world  ')).toBe('hello world');
      expect(sanitizeInput('<script>alert(1)</script>')).toBe('scriptalert(1)/script');
      expect(sanitizeInput("test'quote")).toBe('testquote');
      expect(sanitizeInput('test\x00null')).toBe('testnull');
    });

    it('should handle non-string inputs', () => {
      expect(sanitizeInput(123 as any)).toBe('');
      expect(sanitizeInput(null as any)).toBe('');
      expect(sanitizeInput(undefined as any)).toBe('');
    });
  });

  describe('validateSearchQuery', () => {
    it('should validate and sanitize search queries', () => {
      expect(validateSearchQuery('  hello world  ')).toBe('hello world');
      expect(validateSearchQuery('chert blockchain')).toBe('chert blockchain');
    });

    it('should reject invalid search queries', () => {
      expect(() => validateSearchQuery('')).toThrow(ValidationError);
      expect(() => validateSearchQuery('   ')).toThrow(ValidationError);
      expect(() => validateSearchQuery('x'.repeat(257))).toThrow(ValidationError);
    });
  });
});