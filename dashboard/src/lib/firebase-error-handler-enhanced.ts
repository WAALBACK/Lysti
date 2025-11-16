import { connectionUtils } from './firebase-connection-manager';

/**
 * Enhanced Firebase Error Handler
 * 
 * Provides comprehensive error handling, logging, and recovery
 * mechanisms for Firebase operations.
 */
export class FirebaseErrorHandler {
  private static errorCounts: Map<string, number> = new Map();
  private static readonly MAX_ERROR_COUNT = 10;
  private static readonly ERROR_RESET_INTERVAL = 300000; // 5 minutes

  /**
   * Handle Firebase errors with context and recovery
   */
  static handleError(
    error: any,
    context: ErrorContext,
    options: ErrorHandlingOptions = {}
  ): FirebaseError {
    const firebaseError = this.mapError(error, context);
    
    // Log error with context
    this.logError(firebaseError, context, options);
    
    // Track error frequency
    this.trackError(firebaseError.code);
    
    // Check if we should attempt recovery
    if (options.enableRecovery && this.shouldAttemptRecovery(firebaseError)) {
      firebaseError.recoverable = true;
    }
    
    return firebaseError;
  }

  /**
   * Map Firebase error to standardized error
   */
  private static mapError(error: any, context: ErrorContext): FirebaseError {
    const timestamp = new Date();
    
    if (error instanceof FirebaseError) {
      return error;
    }

    // Handle Firebase Admin SDK errors
    if (error.code) {
      switch (error.code) {
        case 'permission-denied':
          return new FirebaseError(
            'Access denied. Check authentication and security rules.',
            'PERMISSION_DENIED',
            403,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'not-found':
          return new FirebaseError(
            'Document or collection not found.',
            'NOT_FOUND',
            404,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'already-exists':
          return new FirebaseError(
            'Document already exists.',
            'ALREADY_EXISTS',
            409,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'failed-precondition':
          return new FirebaseError(
            'Operation failed precondition check.',
            'FAILED_PRECONDITION',
            400,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'resource-exhausted':
          return new FirebaseError(
            'Resource quota exceeded. Please try again later.',
            'RESOURCE_EXHAUSTED',
            429,
            context,
            timestamp,
            true,
            error.details
          );
          
        case 'unavailable':
          return new FirebaseError(
            'Service temporarily unavailable.',
            'UNAVAILABLE',
            503,
            context,
            timestamp,
            true,
            error.details
          );
          
        case 'deadline-exceeded':
          return new FirebaseError(
            'Operation timed out.',
            'DEADLINE_EXCEEDED',
            408,
            context,
            timestamp,
            true,
            error.details
          );
          
        case 'cancelled':
          return new FirebaseError(
            'Operation was cancelled.',
            'CANCELLED',
            499,
            context,
            timestamp,
            true,
            error.details
          );
          
        case 'data-loss':
          return new FirebaseError(
            'Unrecoverable data loss or corruption.',
            'DATA_LOSS',
            500,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'unknown':
        case 'internal':
          return new FirebaseError(
            'Internal server error.',
            'INTERNAL',
            500,
            context,
            timestamp,
            true,
            error.details
          );
          
        case 'invalid-argument':
          return new FirebaseError(
            'Invalid argument provided.',
            'INVALID_ARGUMENT',
            400,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'out-of-range':
          return new FirebaseError(
            'Operation was attempted past the valid range.',
            'OUT_OF_RANGE',
            400,
            context,
            timestamp,
            false,
            error.details
          );
          
        case 'unauthenticated':
          return new FirebaseError(
            'Request not authenticated.',
            'UNAUTHENTICATED',
            401,
            context,
            timestamp,
            false,
            error.details
          );
          
        default:
          return new FirebaseError(
            error.message || 'Unknown Firebase error',
            'UNKNOWN',
            500,
            context,
            timestamp,
            true,
            error.details
          );
      }
    }

    // Handle network and connection errors
    if (connectionUtils.isConnectionError(error)) {
      return new FirebaseError(
        'Connection error. Please check your network.',
        'CONNECTION_ERROR',
        503,
        context,
        timestamp,
        true,
        { originalError: error.message }
      );
    }

    // Handle generic errors
    return new FirebaseError(
      error.message || 'Unknown error occurred',
      'UNKNOWN',
      500,
      context,
      timestamp,
      true,
      { originalError: error.toString() }
    );
  }

  /**
   * Log error with appropriate level and context
   */
  private static logError(
    error: FirebaseError,
    context: ErrorContext,
    options: ErrorHandlingOptions
  ): void {
    const logData = {
      error: {
        code: error.code,
        message: error.message,
        statusCode: error.statusCode,
        recoverable: error.recoverable,
        timestamp: error.timestamp
      },
      context: {
        operation: context.operation,
        collection: context.collection,
        documentId: context.documentId,
        userId: context.userId,
        metadata: context.metadata
      },
      options
    };

    // Log based on severity
    if (error.statusCode >= 500) {
      console.error('Firebase Error (Server):', logData);
    } else if (error.statusCode >= 400) {
      console.warn('Firebase Error (Client):', logData);
    } else {
      console.info('Firebase Error (Info):', logData);
    }

    // Send to external logging service if configured
    if (options.externalLogging && process.env.NODE_ENV === 'production') {
      this.sendToExternalLogger(logData);
    }
  }

  /**
   * Track error frequency for circuit breaker pattern
   */
  private static trackError(errorCode: string): void {
    const count = this.errorCounts.get(errorCode) || 0;
    this.errorCounts.set(errorCode, count + 1);

    // Reset error counts periodically
    setTimeout(() => {
      this.errorCounts.delete(errorCode);
    }, this.ERROR_RESET_INTERVAL);
  }

  /**
   * Determine if recovery should be attempted
   */
  private static shouldAttemptRecovery(error: FirebaseError): boolean {
    // Don't attempt recovery for client errors
    if (error.statusCode >= 400 && error.statusCode < 500) {
      return false;
    }

    // Check error frequency
    const errorCount = this.errorCounts.get(error.code) || 0;
    if (errorCount > this.MAX_ERROR_COUNT) {
      return false;
    }

    return error.recoverable;
  }

  /**
   * Execute operation with retry logic
   */
  static async executeWithRetry<T>(
    operation: () => Promise<T>,
    context: ErrorContext,
    options: RetryOptions = {}
  ): Promise<T> {
    const {
      maxRetries = 3,
      baseDelay = 1000,
      maxDelay = 30000,
      backoffMultiplier = 2,
      enableJitter = true
    } = options;

    let lastError: FirebaseError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = this.handleError(error, context, { enableRecovery: true });

        // Don't retry on non-recoverable errors
        if (!lastError.recoverable || attempt === maxRetries) {
          break;
        }

        // Calculate delay with exponential backoff
        let delay = Math.min(
          baseDelay * Math.pow(backoffMultiplier, attempt),
          maxDelay
        );

        // Add jitter to prevent thundering herd
        if (enableJitter) {
          delay = delay * (0.5 + Math.random() * 0.5);
        }

        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  /**
   * Send error to external logging service
   */
  private static async sendToExternalLogger(logData: any): Promise<void> {
    try {
      // Implement external logging service integration
      // Example: Sentry, LogRocket, etc.
      console.log('Would send to external logger:', logData);
    } catch (error) {
      console.error('Failed to send to external logger:', error);
    }
  }

  /**
   * Get error statistics
   */
  static getErrorStatistics(): ErrorStatistics {
    const stats: ErrorStatistics = {
      totalErrors: 0,
      errorsByCode: {},
      mostFrequentError: null,
      errorRate: 0
    };

    this.errorCounts.forEach((count, code) => {
      stats.totalErrors += count;
      stats.errorsByCode[code] = count;
      
      if (!stats.mostFrequentError || count > stats.errorsByCode[stats.mostFrequentError]) {
        stats.mostFrequentError = code;
      }
    });

    return stats;
  }

  /**
   * Clear error statistics
   */
  static clearErrorStatistics(): void {
    this.errorCounts.clear();
  }
}

/**
 * Custom Firebase Error class
 */
export class FirebaseError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number,
    public context: ErrorContext,
    public timestamp: Date,
    public recoverable: boolean = false,
    public details?: any
  ) {
    super(message);
    this.name = 'FirebaseError';
  }

  /**
   * Convert to JSON for logging
   */
  toJSON(): object {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      context: this.context,
      timestamp: this.timestamp,
      recoverable: this.recoverable,
      details: this.details
    };
  }
}

/**
 * Error context interface
 */
export interface ErrorContext {
  operation: string;
  collection?: string;
  documentId?: string;
  userId?: string;
  metadata?: Record<string, any>;
}

/**
 * Error handling options
 */
export interface ErrorHandlingOptions {
  enableRecovery?: boolean;
  externalLogging?: boolean;
  suppressLogging?: boolean;
}

/**
 * Retry options interface
 */
export interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  enableJitter?: boolean;
}

/**
 * Error statistics interface
 */
export interface ErrorStatistics {
  totalErrors: number;
  errorsByCode: Record<string, number>;
  mostFrequentError: string | null;
  errorRate: number;
}