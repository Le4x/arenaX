/**
 * Arena Live Backend - Point d'entrée
 */

import 'dotenv/config';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app';
import { initializeWebSocket } from './ws';
import { logger } from './utils/logger';
import { connectDatabase } from './db';

const PORT = process.env.PORT || 3000;
const WS_PORT = process.env.WS_PORT || 3001;

async function bootstrap() {
  try {
    // Connexion à la base de données
    await connectDatabase();
    logger.info('Database connected');

    // Serveur HTTP pour l'API REST
    const httpServer = createServer(app);
    httpServer.listen(PORT, () => {
      logger.info(`🚀 API Server running on port ${PORT}`);
      logger.info(`📝 Environment: ${process.env.NODE_ENV}`);
    });

    // Serveur WebSocket
    const wsServer = createServer();
    const io = new SocketIOServer(wsServer, {
      cors: {
        origin: process.env.CORS_ORIGIN?.split(',') || '*',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
      pingInterval: 30000,
      pingTimeout: 5000,
    });

    initializeWebSocket(io);

    wsServer.listen(WS_PORT, () => {
      logger.info(`🔌 WebSocket Server running on port ${WS_PORT}`);
    });

    // Gestion des erreurs
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    });

    process.on('uncaughtException', error => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received. Starting graceful shutdown...`);

      httpServer.close(() => {
        logger.info('HTTP server closed');
      });

      wsServer.close(() => {
        logger.info('WebSocket server closed');
      });

      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
