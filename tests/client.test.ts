/**
 * @jest-environment node
 */

import { ChertClient } from '../src/client/chertClient';
import { ChertError, ValidationError } from '../src/utils/errors';

describe('ChertClient', () => {
  let client: ChertClient;

  beforeEach(() => {
    client = new ChertClient({
      endpoint: 'https://testnet.chert.com',
      network: 'testnet',
      timeout: 5000,
    });
  });

  describe('constructor', () => {
    it('should create a client with valid configuration', () => {
      expect(client).toBeInstanceOf(ChertClient);
      expect(client.wallet).toBeDefined();
      expect(client.privacy).toBeDefined();
      expect(client.staking).toBeDefined();
      expect(client.governance).toBeDefined();
    });

    it('should throw error for invalid endpoint', () => {
      expect(() => {
        new ChertClient({
          endpoint: 'invalid-url',
          network: 'testnet',
        });
      }).toThrow(ChertError);
    });

    it('should throw error for invalid network', () => {
      expect(() => {
        new ChertClient({
          endpoint: 'https://testnet.chert.com',
          network: 'invalid' as any,
        });
      }).toThrow(ValidationError);
    });

    it('should throw error for missing endpoint', () => {
      expect(() => {
        new ChertClient({
          endpoint: '',
          network: 'testnet',
        });
      }).toThrow(ChertError);
    });

    it('should throw error for missing network', () => {
      expect(() => {
        new ChertClient({
          endpoint: 'https://testnet.chert.com',
          network: '' as any,
        });
      }).toThrow(ChertError);
    });
  });

  describe('getVersion', () => {
    it('should return version information', () => {
      const version = client.getVersion();
      expect(version).toHaveProperty('sdk');
      expect(version.sdk).toBe('0.1.0');
    });
  });

  describe('getConfig', () => {
    it('should return current configuration', () => {
      const config = client.getConfig();
      expect(config.endpoint).toBe('https://testnet.chert.com');
      expect(config.network).toBe('testnet');
      expect(config.timeout).toBe(5000);
    });
  });

  describe('updateConfig', () => {
    it('should update configuration', () => {
      client.updateConfig({
        timeout: 10000,
        headers: { 'X-Test': 'value' },
      });

      const config = client.getConfig();
      expect(config.timeout).toBe(10000);
      expect(config.headers).toEqual({ 'X-Test': 'value' });
    });

    it('should validate endpoint when updating', () => {
      expect(() => {
        client.updateConfig({
          endpoint: 'invalid-url',
        });
      }).toThrow(ValidationError);
    });

    it('should validate network when updating', () => {
      expect(() => {
        client.updateConfig({
          network: 'invalid' as any,
        });
      }).toThrow(ValidationError);
    });
  });

  describe('getBlock', () => {
    it('should validate block height parameter', async () => {
      await expect(client.getBlock(-1)).rejects.toThrow(ChertError);
      await expect(client.getBlock(1.5)).rejects.toThrow(ChertError);
      await expect(client.getBlock(NaN)).rejects.toThrow(ChertError);
    });
  });

  describe('getTransaction', () => {
    it('should validate transaction hash parameter', async () => {
      await expect(client.getTransaction('')).rejects.toThrow(ChertError);
      await expect(client.getTransaction(null as any)).rejects.toThrow(ChertError);
    });
  });

  describe('waitForTransaction', () => {
    it('should timeout waiting for non-existent transaction', async () => {
      const promise = client.waitForTransaction('non_existent_hash', 100, 50);
      await expect(promise).rejects.toThrow(ChertError);
    }, 10000);
  });
});