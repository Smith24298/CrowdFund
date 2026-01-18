/**
 * Debug utility for frontend
 * Provides consistent logging with debug mode support
 */

const DEBUG = import.meta.env.VITE_DEBUG === 'true' || import.meta.env.DEV;

export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG',
  WEB3 = 'WEB3',
  API = 'API',
}

interface LogContext {
  [key: string]: any;
}

/**
 * Format log message with timestamp and level
 */
const formatLog = (level: LogLevel, message: string, context?: LogContext) => {
  const timestamp = new Date().toISOString();
  const contextStr = context ? ` | Context: ${JSON.stringify(context, null, 2)}` : '';
  return `[${timestamp}] [${level}] ${message}${contextStr}`;
};

/**
 * Info log
 */
export const logInfo = (message: string, context?: LogContext) => {
  console.log(formatLog(LogLevel.INFO, message, context));
};

/**
 * Warning log
 */
export const logWarn = (message: string, context?: LogContext) => {
  console.warn(formatLog(LogLevel.WARN, message, context));
};

/**
 * Error log with stack trace
 */
export const logError = (message: string, error?: Error | any, context?: LogContext) => {
  const errorDetails: any = {
    message: error?.message || error,
    ...context,
  };

  if (error?.stack) {
    errorDetails.stack = error.stack;
  }

  console.error(formatLog(LogLevel.ERROR, message, errorDetails));

  // In debug mode, log full error object
  if (DEBUG && error) {
    console.error('[DEBUG] Full Error Object:', error);
    if (error.cause) {
      console.error('[DEBUG] Error Cause:', error.cause);
    }
  }
};

/**
 * Debug log (only in debug mode)
 */
export const logDebug = (message: string, context?: LogContext) => {
  if (DEBUG) {
    console.log(formatLog(LogLevel.DEBUG, message, context));
  }
};

/**
 * Web3 specific logging
 */
export const logWeb3 = (message: string, context?: LogContext) => {
  if (DEBUG) {
    console.log(`🔷 ${formatLog(LogLevel.WEB3, message, context)}`);
  }
};

/**
 * API specific logging
 */
export const logApi = (message: string, context?: LogContext) => {
  if (DEBUG) {
    console.log(`📡 ${formatLog(LogLevel.API, message, context)}`);
  }
};

/**
 * Log function execution time
 */
export const logTiming = (label: string, startTime: number) => {
  const duration = Date.now() - startTime;
  logDebug(`${label} took ${duration}ms`);
  return duration;
};

/**
 * Create a debug group for related logs
 */
export const logGroup = (label: string, callback: () => void) => {
  if (DEBUG) {
    console.group(`🔍 ${label}`);
    callback();
    console.groupEnd();
  } else {
    callback();
  }
};

/**
 * Log environment info
 */
export const logEnv = () => {
  if (DEBUG) {
    logInfo('Environment Info', {
      mode: import.meta.env.MODE,
      dev: import.meta.env.DEV,
      contractAddress: import.meta.env.VITE_CONTRACT_ADDRESS ? 'Set' : 'Not set',
      apiUrl: import.meta.env.VITE_API_URL || 'Not set',
      rpcUrl: import.meta.env.VITE_RPC_URL ? 'Set' : 'Not set',
    });
  }
};
