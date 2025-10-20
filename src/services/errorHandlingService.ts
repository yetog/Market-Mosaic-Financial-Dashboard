import { toast } from '@/components/ui/use-toast';

export interface ErrorLog {
  id: string;
  timestamp: string;
  level: 'error' | 'warning' | 'info';
  source: string;
  message: string;
  stack?: string;
  metadata?: Record<string, any>;
  userAgent?: string;
  url?: string;
}

export interface ErrorPattern {
  pattern: string | RegExp;
  userMessage: string;
  shouldReport: boolean;
  retryable: boolean;
}

class ErrorHandlingService {
  private errorLogs: ErrorLog[] = [];
  private maxLogs = 1000;
  private errorPatterns: ErrorPattern[] = [
    {
      pattern: /network|fetch|ENOTFOUND|ERR_NETWORK/i,
      userMessage: 'Network connection issue. Please check your internet connection and try again.',
      shouldReport: false,
      retryable: true
    },
    {
      pattern: /timeout|ETIMEDOUT/i,
      userMessage: 'Request timed out. The server may be busy, please try again in a moment.',
      shouldReport: false,
      retryable: true
    },
    {
      pattern: /401|unauthorized/i,
      userMessage: 'Authentication required. Please check your credentials.',
      shouldReport: false,
      retryable: false
    },
    {
      pattern: /403|forbidden/i,
      userMessage: 'Access denied. You don\'t have permission to perform this action.',
      shouldReport: false,
      retryable: false
    },
    {
      pattern: /404|not found/i,
      userMessage: 'The requested resource was not found.',
      shouldReport: false,
      retryable: false
    },
    {
      pattern: /500|internal server error/i,
      userMessage: 'Server error occurred. Please try again later.',
      shouldReport: true,
      retryable: true
    },
    {
      pattern: /rate limit|too many requests/i,
      userMessage: 'Too many requests. Please wait a moment before trying again.',
      shouldReport: false,
      retryable: true
    }
  ];

  logError(
    source: string,
    error: Error | string,
    level: 'error' | 'warning' | 'info' = 'error',
    metadata?: Record<string, any>
  ): string {
    const errorLog: ErrorLog = {
      id: this.generateId(),
      timestamp: new Date().toISOString(),
      level,
      source,
      message: typeof error === 'string' ? error : error.message,
      stack: typeof error === 'object' ? error.stack : undefined,
      metadata,
      userAgent: navigator?.userAgent,
      url: window?.location?.href
    };

    this.errorLogs.unshift(errorLog);

    // Keep only the most recent logs
    if (this.errorLogs.length > this.maxLogs) {
      this.errorLogs = this.errorLogs.slice(0, this.maxLogs);
    }

    // Console logging for development
    if (process.env.NODE_ENV === 'development') {
      console.group(`🚨 ${level.toUpperCase()}: ${source}`);
      console.error(errorLog.message);
      if (errorLog.stack) console.error(errorLog.stack);
      if (metadata) console.table(metadata);
      console.groupEnd();
    }

    return errorLog.id;
  }

  handleError(
    source: string,
    error: Error | string,
    options: {
      showToast?: boolean;
      customMessage?: string;
      metadata?: Record<string, any>;
      level?: 'error' | 'warning' | 'info';
    } = {}
  ): {
    errorId: string;
    userMessage: string;
    isRetryable: boolean;
  } {
    const {
      showToast = true,
      customMessage,
      metadata,
      level = 'error'
    } = options;

    const errorId = this.logError(source, error, level, metadata);
    const errorMessage = typeof error === 'string' ? error : error.message;

    const pattern = this.findErrorPattern(errorMessage);
    const userMessage = customMessage || pattern?.userMessage || 'An unexpected error occurred.';
    const isRetryable = pattern?.retryable ?? false;

    if (showToast) {
      toast({
        variant: level === 'error' ? 'destructive' : 'default',
        title: level === 'error' ? 'Error' : level === 'warning' ? 'Warning' : 'Information',
        description: userMessage,
        duration: level === 'error' ? 5000 : 3000
      });
    }

    // Report error if needed
    if (pattern?.shouldReport) {
      this.reportError(errorId, errorMessage, metadata);
    }

    return {
      errorId,
      userMessage,
      isRetryable
    };
  }

  async withErrorHandling<T>(
    source: string,
    operation: () => Promise<T>,
    options: {
      fallback?: T;
      retries?: number;
      retryDelay?: number;
      showToast?: boolean;
      customMessage?: string;
    } = {}
  ): Promise<T | null> {
    const {
      fallback = null,
      retries = 0,
      retryDelay = 1000,
      showToast = true,
      customMessage
    } = options;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        const errorInfo = this.handleError(source, error as Error, {
          showToast: showToast && attempt === retries, // Only show toast on final attempt
          customMessage
        });

        // If not retryable or this is the last attempt, break
        if (!errorInfo.isRetryable || attempt === retries) {
          break;
        }

        // Wait before retrying
        if (retryDelay > 0) {
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
      }
    }

    return fallback as T;
  }

  // Wrapper for non-async operations
  withSyncErrorHandling<T>(
    source: string,
    operation: () => T,
    options: {
      fallback?: T;
      showToast?: boolean;
      customMessage?: string;
    } = {}
  ): T | null {
    const { fallback = null, showToast = true, customMessage } = options;

    try {
      return operation();
    } catch (error) {
      this.handleError(source, error as Error, {
        showToast,
        customMessage
      });
      return fallback as T;
    }
  }

  private findErrorPattern(errorMessage: string): ErrorPattern | undefined {
    return this.errorPatterns.find(pattern => {
      if (typeof pattern.pattern === 'string') {
        return errorMessage.toLowerCase().includes(pattern.pattern.toLowerCase());
      } else {
        return pattern.pattern.test(errorMessage);
      }
    });
  }

  private generateId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async reportError(
    errorId: string,
    message: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    // In a real application, you would send this to an error reporting service
    // like Sentry, Bugsnag, or your own logging endpoint
    try {
      console.log('📊 Error reported:', { errorId, message, metadata });

      // Example of sending to an error reporting service:
      // await fetch('/api/errors', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ errorId, message, metadata })
      // });
    } catch (reportingError) {
      console.error('Failed to report error:', reportingError);
    }
  }

  // Get error logs for debugging/monitoring
  getErrorLogs(filters?: {
    level?: 'error' | 'warning' | 'info';
    source?: string;
    since?: Date;
    limit?: number;
  }): ErrorLog[] {
    let logs = [...this.errorLogs];

    if (filters) {
      if (filters.level) {
        logs = logs.filter(log => log.level === filters.level);
      }
      if (filters.source) {
        logs = logs.filter(log => log.source.includes(filters.source!));
      }
      if (filters.since) {
        logs = logs.filter(log => new Date(log.timestamp) >= filters.since!);
      }
      if (filters.limit) {
        logs = logs.slice(0, filters.limit);
      }
    }

    return logs;
  }

  // Get error statistics
  getErrorStats(): {
    totalErrors: number;
    errorsByLevel: Record<string, number>;
    errorsBySource: Record<string, number>;
    recentErrors: number; // Last hour
    topErrors: Array<{ message: string; count: number }>;
  } {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const errorsByLevel = this.errorLogs.reduce((acc, log) => {
      acc[log.level] = (acc[log.level] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const errorsBySource = this.errorLogs.reduce((acc, log) => {
      acc[log.source] = (acc[log.source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const recentErrors = this.errorLogs.filter(log =>
      new Date(log.timestamp) >= hourAgo
    ).length;

    const errorCounts = this.errorLogs.reduce((acc, log) => {
      const key = log.message.slice(0, 100); // First 100 chars as key
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topErrors = Object.entries(errorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([message, count]) => ({ message, count }));

    return {
      totalErrors: this.errorLogs.length,
      errorsByLevel,
      errorsBySource,
      recentErrors,
      topErrors
    };
  }

  // Clear error logs
  clearLogs(): void {
    this.errorLogs = [];
  }

  // Add custom error pattern
  addErrorPattern(pattern: ErrorPattern): void {
    this.errorPatterns.push(pattern);
  }

  // Remove error pattern
  removeErrorPattern(pattern: string | RegExp): void {
    this.errorPatterns = this.errorPatterns.filter(p => p.pattern !== pattern);
  }
}

// Create singleton instance
export const errorHandler = new ErrorHandlingService();

// Global error handler for unhandled errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    errorHandler.handleError('global', event.error || event.message, {
      metadata: {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      }
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    errorHandler.handleError('global', event.reason || 'Unhandled promise rejection', {
      metadata: {
        type: 'unhandledrejection'
      }
    });
  });
}

// React Error Boundary Component will be added back later
// Temporarily removed to resolve JSX parsing issues