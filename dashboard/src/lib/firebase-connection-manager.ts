import { adminDb } from './firebase-admin';

/**
 * Firebase Connection Manager
 * 
 * Handles connection state, health checks, and connection recovery
 * for Firebase Firestore operations.
 */
export class FirebaseConnectionManager {
  private static instance: FirebaseConnectionManager;
  private isConnected: boolean = false;
  private connectionCheckInterval: NodeJS.Timeout | null = null;
  private readonly HEALTH_CHECK_INTERVAL = 30000; // 30 seconds

  private constructor() {
    this.initializeConnection();
  }

  public static getInstance(): FirebaseConnectionManager {
    if (!FirebaseConnectionManager.instance) {
      FirebaseConnectionManager.instance = new FirebaseConnectionManager();
    }
    return FirebaseConnectionManager.instance;
  }

  /**
   * Initialize connection and start health checks
   */
  private async initializeConnection(): Promise<void> {
    try {
      await this.checkConnection();
      this.startHealthChecks();
    } catch (error) {
      console.error('Failed to initialize Firebase connection:', error);
      this.isConnected = false;
    }
  }

  /**
   * Check if Firebase is connected and accessible
   */
  public async checkConnection(): Promise<boolean> {
    try {
      if (!adminDb) {
        throw new Error('Firebase Admin not initialized');
      }

      // Perform a simple read operation to test connection
      const testCollection = adminDb.collection('_connection_test');
      await testCollection.limit(1).get();
      
      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('Firebase connection check failed:', error);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Get current connection status
   */
  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  /**
   * Wait for connection to be established
   */
  public async waitForConnection(timeout: number = 10000): Promise<boolean> {
    const startTime = Date.now();
    
    while (!this.isConnected && (Date.now() - startTime) < timeout) {
      await this.checkConnection();
      if (!this.isConnected) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return this.isConnected;
  }

  /**
   * Start periodic health checks
   */
  private startHealthChecks(): void {
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
    }

    this.connectionCheckInterval = setInterval(async () => {
      await this.checkConnection();
    }, this.HEALTH_CHECK_INTERVAL);
  }

  /**
   * Stop health checks
   */
  public stopHealthChecks(): void {
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
      this.connectionCheckInterval = null;
    }
  }

  /**
   * Force reconnection attempt
   */
  public async reconnect(): Promise<boolean> {
    this.isConnected = false;
    return await this.checkConnection();
  }

  /**
   * Get connection metrics
   */
  public getConnectionMetrics(): ConnectionMetrics {
    return {
      isConnected: this.isConnected,
      lastCheckTime: new Date(),
      healthCheckInterval: this.HEALTH_CHECK_INTERVAL
    };
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    this.stopHealthChecks();
  }
}

/**
 * Connection metrics interface
 */
export interface ConnectionMetrics {
  isConnected: boolean;
  lastCheckTime: Date;
  healthCheckInterval: number;
}

/**
 * Connection utility functions
 */
export const connectionUtils = {
  /**
   * Execute operation with connection check
   */
  async executeWithConnectionCheck<T>(
    operation: () => Promise<T>,
    retryOnFailure: boolean = true
  ): Promise<T> {
    const connectionManager = FirebaseConnectionManager.getInstance();
    
    // Check connection before operation
    if (!connectionManager.getConnectionStatus()) {
      const connected = await connectionManager.waitForConnection();
      if (!connected) {
        throw new Error('Firebase connection not available');
      }
    }

    try {
      return await operation();
    } catch (error) {
      // If operation fails and retry is enabled, try to reconnect
      if (retryOnFailure) {
        const reconnected = await connectionManager.reconnect();
        if (reconnected) {
          return await operation();
        }
      }
      throw error;
    }
  },

  /**
   * Check if error is connection-related
   */
  isConnectionError(error: any): boolean {
    if (!error) return false;
    
    const connectionErrorCodes = [
      'unavailable',
      'deadline-exceeded',
      'internal',
      'cancelled'
    ];
    
    return connectionErrorCodes.includes(error.code) ||
           error.message?.includes('connection') ||
           error.message?.includes('network');
  },

  /**
   * Get retry delay based on attempt number
   */
  getRetryDelay(attempt: number, baseDelay: number = 1000): number {
    return Math.min(baseDelay * Math.pow(2, attempt), 30000); // Max 30 seconds
  }
};

// Initialize connection manager singleton
export const connectionManager = FirebaseConnectionManager.getInstance();