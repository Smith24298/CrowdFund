/**
 * Enhanced logger utility with debug mode support
 */

const DEBUG = process.env.DEBUG === 'true' || process.env.NODE_ENV === 'development';

export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG',
}

interface LogContext {
  [key: string]: any;
}

/**
 * Format log message with timestamp and level
 */
const formatLog = (level: LogLevel, message: string, context?: LogContext) => {
  const timestamp = new Date().toISOString();
  const contextStr = context ? ` | Context: ${JSON.stringify(context)}` : '';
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
    stack: error?.stack,
    ...context,
  };

  console.error(formatLog(LogLevel.ERROR, message, errorDetails));

  // In debug mode, log full error object
  if (DEBUG && error) {
    console.error('[DEBUG] Full Error Object:', error);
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
 * Log database operation
 */
export const logDb = (operation: string, collection: string, details?: any) => {
  logDebug(`DB ${operation}`, { collection, ...details });
};

/**
 * Log API request/response
 */
export const logApi = (method: string, path: string, status?: number, duration?: number) => {
  const emoji = status ? (status >= 500 ? '❌' : status >= 400 ? '⚠️' : '✅') : '📡';
  const statusStr = status ? ` - ${status}` : '';
  const durationStr = duration ? ` - ${duration}ms` : '';
  logInfo(`${emoji} ${method} ${path}${statusStr}${durationStr}`);
};
