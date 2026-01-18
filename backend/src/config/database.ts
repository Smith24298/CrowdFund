import mongoose from 'mongoose';
import { logInfo, logError, logDebug } from '../utils/logger';

/**
 * Connect to MongoDB
 */
export const connectDatabase = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/fundchain';
  
  logDebug('Attempting MongoDB connection', { uri: mongoUri.replace(/\/\/.*@/, '//***:***@') });
  
  try {
    await mongoose.connect(mongoUri);
    logInfo('✅ MongoDB connected successfully');
    
    // Log connection details in debug mode
    if (process.env.DEBUG === 'true') {
      logDebug('MongoDB connection details', {
        host: mongoose.connection.host,
        port: mongoose.connection.port,
        name: mongoose.connection.name,
        readyState: mongoose.connection.readyState,
      });
    }
  } catch (error: any) {
    logError('❌ MongoDB connection error', error, {
      uri: mongoUri.replace(/\/\/.*@/, '//***:***@'),
      errorCode: error.code,
      errorName: error.name,
    });
    process.exit(1);
  }
  
  // Log connection events
  mongoose.connection.on('error', (err) => {
    logError('MongoDB connection error after initial connect', err);
  });
  
  mongoose.connection.on('disconnected', () => {
    logError('MongoDB disconnected');
  });
  
  mongoose.connection.on('reconnected', () => {
    logInfo('MongoDB reconnected');
  });
};
