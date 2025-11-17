/**
 * Game Events Handler - Gère les événements généraux du jeu
 */

import type { Socket } from 'socket.io';
import type { GameManager } from '../game-manager';
import { logger } from '../../utils/logger';

export function handleGameEvents(socket: Socket, gameManager: GameManager) {
  /**
   * Rejoindre une partie avec un PIN
   */
  socket.on('join_game', async (data: { pin: string; teamName: string; color?: string }) => {
    try {
      const { pin, teamName, color } = data;

      const game = gameManager.getGameByPin(pin);
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }

      // Créer l'équipe
      const team = {
        id: `team_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: teamName,
        color: color || '#9D4EDD',
        gameSessionId: game.session.id,
        score: 0,
        rank: 1,
        isConnected: true,
        joinedAt: new Date(),
        lastSeenAt: new Date(),
      };

      const added = gameManager.addTeam(game.session.id, team, socket.id);
      if (!added) {
        socket.emit('error', { message: 'Game is full or cannot join' });
        return;
      }

      // Rejoindre la room Socket.io
      socket.join(game.session.id);

      // Confirmer la connexion
      socket.emit('team_joined', {
        team,
        gameSession: game.session,
        totalTeams: game.teams.size,
      });

      // Notifier tout le monde
      socket.to(game.session.id).emit('team_joined', {
        team,
        totalTeams: game.teams.size,
      });

      logger.info(`Team ${teamName} joined game ${pin}`);
    } catch (error) {
      logger.error('Error in join_game:', error);
      socket.emit('error', { message: 'Failed to join game' });
    }
  });

  /**
   * Quitter une partie
   */
  socket.on('leave_game', (data: { gameSessionId: string; teamId: string }) => {
    try {
      const { gameSessionId, teamId } = data;

      gameManager.removeTeam(gameSessionId, teamId);

      socket.leave(gameSessionId);
      socket.to(gameSessionId).emit('team_left', { teamId });

      logger.info(`Team ${teamId} left game ${gameSessionId}`);
    } catch (error) {
      logger.error('Error in leave_game:', error);
    }
  });

  /**
   * Récupérer le classement
   */
  socket.on('get_leaderboard', (data: { gameSessionId: string }) => {
    try {
      const { gameSessionId } = data;
      const leaderboard = gameManager.getLeaderboard(gameSessionId);

      socket.emit('leaderboard_update', { leaderboard });
    } catch (error) {
      logger.error('Error in get_leaderboard:', error);
    }
  });
}
