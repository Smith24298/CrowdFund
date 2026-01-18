import { Request, Response, NextFunction } from 'express';

/**
 * Request logging middleware
 * Logs all incoming requests with method, path, IP, and timestamp
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;
  const ip = req.ip || req.socket.remoteAddress;
  const userAgent = req.get('user-agent') || 'Unknown';

  console.log(`[${timestamp}] ${method} ${path} - IP: ${ip} - UA: ${userAgent.substring(0, 50)}`);

  // Log request body in debug mode (excluding sensitive data)
  if (process.env.DEBUG === 'true') {
    const body = { ...req.body };
    // Don't log potential sensitive fields
    if (body.password) body.password = '[REDACTED]';
    if (body.privateKey) body.privateKey = '[REDACTED]';
    console.log(`[DEBUG] Request Body:`, JSON.stringify(body, null, 2));
  }

  next();
};

/**
 * Response logging middleware
 * Logs response status and time taken
 */
export const responseLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const statusEmoji = status >= 500 ? '❌' : status >= 400 ? '⚠️' : '✅';
    
    console.log(
      `${statusEmoji} [${req.method}] ${req.path} - ${status} - ${duration}ms`
    );

    // Log response body in debug mode for errors
    if (process.env.DEBUG === 'true' && status >= 400) {
      // Note: Response body is already sent, so we log what we know
      console.log(`[DEBUG] Error Response - Status: ${status}`);
    }
  });

  next();
};
