import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDatabase } from './config/database';
import campaignRoutes from './routes/campaignRoutes';
import { requestLogger, responseLogger } from './middleware/logger';
import { logInfo, logError, logDebug, logApi } from './utils/logger';

// Load environment variables
dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;
const DEBUG = process.env.DEBUG === 'true' || process.env.NODE_ENV === 'development';

// Log startup info
logInfo('🚀 Starting FundChain Backend API');
logDebug('Debug mode enabled');
logDebug('Environment variables', {
  NODE_ENV: process.env.NODE_ENV,
  PORT,
  DEBUG,
  MONGODB_URI: process.env.MONGODB_URI ? 'Set' : 'Not set',
});

// Middleware
app.use(cors());
app.use(express.json());

// Request/Response logging
app.use(requestLogger);
app.use(responseLogger);

// Health check
app.get('/health', (req: Request, res: Response) => {
  logDebug('Health check requested');
  res.json({ 
    status: 'ok', 
    message: 'FundChain Backend API',
    timestamp: new Date().toISOString(),
    debug: DEBUG,
  });
});

// Routes
app.use('/api/campaigns', campaignRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  logError('Route not found', undefined, { path: req.path, method: req.method });
  res.status(404).json({ 
    error: 'Route not found',
    path: req.path,
    method: req.method,
  });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logError('Unhandled error', err, {
    path: req.path,
    method: req.method,
    body: req.body,
    query: req.query,
    params: req.params,
  });

  // Send detailed error in debug mode, generic in production
  const errorResponse: any = {
    error: 'Internal server error',
    timestamp: new Date().toISOString(),
  };

  if (DEBUG) {
    errorResponse.message = err.message;
    errorResponse.stack = err.stack;
    errorResponse.details = {
      path: req.path,
      method: req.method,
    };
  }

  res.status(err.status || 500).json(errorResponse);
});

// Start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 API available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
