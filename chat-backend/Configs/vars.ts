import dotenv from 'dotenv';

dotenv.config();

/**
 * Validate required environment variables
 */
export const validateEnv = () => {
  const required = ['JWT_SECRET'];
  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

export const PORT = process.env.PORT || 5000;
export const JWT_SECRET = process.env.JWT_SECRET as string;
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8081';

// Database
export const POSTGRES_HOST = process.env.POSTGRES_HOST || 'postgres';
export const POSTGRES_PORT = parseInt(process.env.POSTGRES_PORT || '5432');
export const POSTGRES_USER = process.env.POSTGRES_USER || 'user';
export const POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD || 'password';
export const POSTGRES_DB = process.env.POSTGRES_DB || 'chat_db';

/**
 * CORS origins for Socket.IO
 * In development, allow any local network IP (192.168.x.x, 10.x.x.x, etc.)
 * to handle dynamic IP changes when PC network changes
 */
export const getSocketIOOrigins = (): string | RegExp | (string | RegExp)[] => {
  if (NODE_ENV === 'development') {
    // Allow localhost and all private IP ranges for development
    return [
      'http://localhost:8081',
      'http://localhost:3000',
      'http://localhost:5000',
      /^http:\/\/192\.168\..*/,      // 192.168.x.x
      /^http:\/\/10\..*/,             // 10.x.x.x
      /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\..*/,  // 172.16.x.x - 172.31.x.x
      /^http:\/\/127\..*/,            // 127.x.x.x
    ];
  }
  
  // Production: only allow configured frontend URL
  return FRONTEND_URL;
};
