/**
 * Team Events Handler - Gère les événements des équipes
 */

import type { Socket } from 'socket.io';
import type { GameManager } from '../game-manager';
import { logger } from '../../utils/logger';

export function handleTeamEvents(socket: Socket, gameManager: GameManager) {
  /**
   * Buzzer pressé
   */
  socket.on('buzzer_press', (data: { gameSessionId: string; teamId: string }) => {
    try {
      const { gameSessionId, teamId } = data;

      const result = gameManager.recordBuzzer(gameSessionId, teamId);

      const game = gameManager.getGame(gameSessionId);
      if (!game) return;

      const team = game.teams.get(teamId);
      if (!team) return;

      // Notifier l'équipe
      socket.emit('buzzer_pressed', {
        isFirst: result.isFirst,
        position: result.position,
      });

      // Si c'est le premier, notifier tout le monde
      if (result.isFirst) {
        socket.to(gameSessionId).emit('buzzer_first', {
          teamId,
          teamName: team.name,
          teamColor: team.color,
        });
      }

      logger.info(`Buzzer pressed: team ${teamId}, first: ${result.isFirst}, pos: ${result.position}`);
    } catch (error) {
      logger.error('Error in buzzer_press:', error);
      socket.emit('error', { message: 'Failed to register buzzer' });
    }
  });

  /**
   * Soumettre une réponse
   */
  socket.on('submit_answer', (data: { gameSessionId: string; teamId: string; answer: any }) => {
    try {
      const { gameSessionId, teamId, answer } = data;

      const recorded = gameManager.recordAnswer(gameSessionId, teamId, answer);

      if (!recorded) {
        socket.emit('error', { message: 'Answer not recorded (already answered or question inactive)' });
        return;
      }

      socket.emit('answer_submitted', {
        success: true,
        timestamp: Date.now(),
      });

      // Notifier l'hôte
      const game = gameManager.getGame(gameSessionId);
      if (game) {
        socket.to(game.hostSocketId).emit('team_answer', {
          teamId,
          answer,
          timestamp: Date.now(),
        });
      }

      logger.info(`Answer submitted: team ${teamId}, answer: ${answer}`);
    } catch (error) {
      logger.error('Error in submit_answer:', error);
      socket.emit('error', { message: 'Failed to submit answer' });
    }
  });

  /**
   * Heartbeat de présence
   */
  socket.on('presence_ping', (data: { gameSessionId: string; teamId: string }) => {
    try {
      const { gameSessionId, teamId } = data;

      const game = gameManager.getGame(gameSessionId);
      if (!game) return;

      const team = game.teams.get(teamId);
      if (team) {
        team.lastSeenAt = new Date();
        team.isConnected = true;
      }
    } catch (error) {
      logger.error('Error in presence_ping:', error);
    }
  });
}
