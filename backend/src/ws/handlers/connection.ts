/**
 * Connection Handler - Gère les connexions WebSocket
 */

import type { Socket } from 'socket.io';
import type { GameManager } from '../game-manager';
import { logger } from '../../utils/logger';

export function handleConnection(socket: Socket, gameManager: GameManager) {
  // Ping/Pong pour keepalive
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() });
  });

  // Test de connexion
  socket.on('test', () => {
    socket.emit('test_response', {
      status: 'ok',
      timestamp: Date.now(),
    });
  });

  logger.debug(`Connection handler registered for socket ${socket.id}`);
}
