import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import {
  ClientConfig,
  JsonRpcRequest,
  JsonRpcResponse,
  ApiResponse,
  NetworkStatus,
  Block,
  Transaction,
  ChertErrorDetails,
} from '../types';
import { ChertError, NetworkError } from '../utils/errors';

/**
 * HTTP client for communicating with Chert blockchain nodes
 */
export class HttpClient {
  private readonly axios: AxiosInstance;
  private readonly config: ClientConfig;
  private requestId = 1;

  constructor(config: ClientConfig) {
    this.config = config;
    
    // Validate configuration
    this.validateConfig(config);

    // Create axios instance with default configuration
    this.axios = axios.create({
      baseURL: config.endpoint,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': '@chert/sdk-typescript/0.1.0',
        ...config.headers,
      },
    });

    // Add request interceptor for authentication
    this.axios.interceptors.request.use((requestConfig) => {
      if (config.apiKey) {
        requestConfig.headers['Authorization'] = `Bearer ${config.apiKey}`;
      }
      return requestConfig;
    });

    // Add response interceptor for error handling
    this.axios.interceptors.response.use(
      (response) => response,
      (error) => {
        throw new NetworkError(
          `Network request failed: ${error.message}`,
          'NETWORK_ERROR',
          error.response?.data
        );
      }
    );
  }

  /**
   * Validate client configuration
   */
  private validateConfig(config: ClientConfig): void {
    if (!config.endpoint) {
      throw new ChertError('Endpoint is required', 'INVALID_CONFIG');
    }

    if (!config.network) {
      throw new ChertError('Network is required', 'INVALID_CONFIG');
    }

    if (!['mainnet', 'testnet', 'devnet'].includes(config.network)) {
      throw new ChertError('Invalid network type', 'INVALID_CONFIG');
    }

    // Validate endpoint URL
    try {
      new URL(config.endpoint);
    } catch {
      throw new ChertError('Invalid endpoint URL', 'INVALID_CONFIG');
    }
  }

  /**
   * Make a JSON-RPC request
   */
  async rpc<T = any>(method: string, params: any = {}): Promise<T> {
    const request: JsonRpcRequest = {
      jsonrpc: '2.0',
      method,
      params,
      id: this.requestId++,
    };

    try {
      const response = await this.axios.post('/jsonrpc', request);
      const rpcResponse: JsonRpcResponse<T> = response.data;

      if (rpcResponse.error) {
        throw new ChertError(
          rpcResponse.error.message,
          `RPC_ERROR_${rpcResponse.error.code}`,
          rpcResponse.error.data
        );
      }

      if (rpcResponse.result === undefined) {
        throw new ChertError('Invalid RPC response', 'INVALID_RESPONSE');
      }

      return rpcResponse.result;
    } catch (error) {
      if (error instanceof ChertError) {
        throw error;
      }
      throw new NetworkError(
        `RPC request failed: ${error}`,
        'RPC_REQUEST_FAILED',
        { method, params }
      );
    }
  }

  /**
   * Make a REST API request
   */
  async request<T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axios.request<ApiResponse<T>>({
        method,
        url: path,
        data,
        ...config,
      });

      const apiResponse = response.data;

      if (!apiResponse.success) {
        throw new ChertError(
          apiResponse.error?.message || 'API request failed',
          apiResponse.error?.code || 'API_ERROR',
          apiResponse.error?.data
        );
      }

      return apiResponse.data;
    } catch (error) {
      if (error instanceof ChertError) {
        throw error;
      }
      throw new NetworkError(
        `API request failed: ${error}`,
        'API_REQUEST_FAILED',
        { method, path, data }
      );
    }
  }

  /**
   * Get network status
   */
  async getNetworkStatus(): Promise<NetworkStatus> {
    return this.request<NetworkStatus>('GET', '/network/status');
  }

  /**
   * Get latest block
   */
  async getLatestBlock(): Promise<Block> {
    return this.request<Block>('GET', '/blocks/latest');
  }

  /**
   * Get block by height
   */
  async getBlock(height: number): Promise<Block> {
    return this.request<Block>('GET', `/blocks/${height}`);
  }

  /**
   * Get transaction by hash
   */
  async getTransaction(hash: string): Promise<Transaction> {
    return this.request<Transaction>('GET', `/transaction/${hash}`);
  }

  /**
   * Get transaction status
   */
  async getTransactionStatus(hash: string): Promise<{ status: string }> {
    return this.request<{ status: string }>('GET', `/transaction/${hash}/status`);
  }

  /**
   * Get current client configuration
   */
  getConfig(): ClientConfig {
    return { ...this.config };
  }

  /**
   * Update client configuration
   */
  updateConfig(newConfig: Partial<ClientConfig>): void {
    Object.assign(this.config, newConfig);
    
    // Update axios instance if needed
    if (newConfig.endpoint) {
      this.axios.defaults.baseURL = newConfig.endpoint;
    }
    
    if (newConfig.timeout) {
      this.axios.defaults.timeout = newConfig.timeout;
    }
    
    if (newConfig.headers) {
      Object.assign(this.axios.defaults.headers, newConfig.headers);
    }
  }
}