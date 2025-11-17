/**
 * WebSocket Server Initialization
 */

import { Server as SocketIOServer } from 'socket.io';
import { logger } from '../utils/logger';
import { GameManager } from './game-manager';
import { handleConnection } from './handlers/connection';
import { handleGameEvents } from './handlers/game-events';
import { handleHostEvents } from './handlers/host-events';
import { handleTeamEvents } from './handlers/team-events';

const gameManager = new GameManager();

export function initializeWebSocket(io: SocketIOServer) {
  logger.info('Initializing WebSocket server');

  io.on('connection', socket => {
    logger.debug(`Client connected: ${socket.id}`);

    // Handle connection
    handleConnection(socket, gameManager);

    // Handle game events
    handleGameEvents(socket, gameManager);

    // Handle host events
    handleHostEvents(socket, gameManager);

    // Handle team events
    handleTeamEvents(socket, gameManager);

    socket.on('disconnect', reason => {
      logger.debug(`Client disconnected: ${socket.id}, reason: ${reason}`);
      gameManager.handleDisconnect(socket.id);
    });
  });

  // Cleanup task - check for stale games every 5 minutes
  setInterval(() => {
    gameManager.cleanupStaleGames();
  }, 5 * 60 * 1000);

  return io;
}

export { gameManager };
