/**
 * Host Events Handler - Gère les événements de l'hôte/régie
 */

import type { Socket } from 'socket.io';
import type { GameManager } from '../game-manager';
import type { Question } from '@arena/shared';
import { GameState } from '@arena/shared';
import { logger } from '../../utils/logger';

export function handleHostEvents(socket: Socket, gameManager: GameManager) {
  /**
   * L'hôte se connecte à une partie
   */
  socket.on('host_connect', (data: { gameSessionId: string }) => {
    try {
      const { gameSessionId } = data;
      const game = gameManager.getGame(gameSessionId);

      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }

      // Mettre à jour le socket de l'hôte
      game.hostSocketId = socket.id;

      socket.join(gameSessionId);

      socket.emit('host_connected', {
        gameSession: game.session,
        teams: Array.from(game.teams.values()),
      });

      // Notifier tous les joueurs
      socket.to(gameSessionId).emit('host_connected', {});

      logger.info(`Host connected to game ${gameSessionId}`);
    } catch (error) {
      logger.error('Error in host_connect:', error);
      socket.emit('error', { message: 'Failed to connect as host' });
    }
  });

  /**
   * Démarrer une question
   */
  socket.on('start_question', (data: { gameSessionId: string; question: Question }) => {
    try {
      const { gameSessionId, question } = data;

      const questionState = gameManager.startQuestion(
        gameSessionId,
        question,
        question.duration
      );

      if (!questionState) {
        socket.emit('error', { message: 'Failed to start question' });
        return;
      }

      gameManager.updateGameState(gameSessionId, GameState.QUESTION_ACTIVE);

      // Préparer la question sans la réponse pour les joueurs
      const questionForPlayers = {
        ...question,
        correctAnswer: undefined,
        acceptedAnswers: undefined,
      };

      // Diffuser à tous
      socket.to(gameSessionId).emit('question_start', {
        question: questionForPlayers,
        duration: question.duration,
        endsAt: questionState.endsAt.getTime(),
      });

      socket.emit('question_started', {
        question,
        questionState,
      });

      logger.info(`Question started: ${question.id} in game ${gameSessionId}`);
    } catch (error) {
      logger.error('Error in start_question:', error);
      socket.emit('error', { message: 'Failed to start question' });
    }
  });

  /**
   * Terminer une question
   */
  socket.on('end_question', (data: { gameSessionId: string }) => {
    try {
      const { gameSessionId } = data;

      gameManager.endQuestion(gameSessionId);
      gameManager.updateGameState(gameSessionId, GameState.QUESTION_REVEAL);

      socket.to(gameSessionId).emit('question_end', {});

      logger.info(`Question ended in game ${gameSessionId}`);
    } catch (error) {
      logger.error('Error in end_question:', error);
    }
  });

  /**
   * Révéler la réponse
   */
  socket.on('reveal_answer', (data: { gameSessionId: string; correctAnswer: any }) => {
    try {
      const { gameSessionId, correctAnswer } = data;

      gameManager.revealAnswer(gameSessionId);

      const game = gameManager.getGame(gameSessionId);
      if (!game || !game.questionState) {
        return;
      }

      // Calculer les réponses correctes/incorrectes
      const teamAnswers = Array.from(game.answers.entries()).map(([teamId, answer]) => {
        // Logique de vérification de réponse à implémenter
        const isCorrect = answer.answer === correctAnswer;
        return {
          teamId,
          answer: answer.answer,
          isCorrect,
          points: isCorrect ? 100 : 0,
        };
      });

      socket.to(gameSessionId).emit('question_reveal', {
        correctAnswer,
        teamAnswers,
      });

      logger.info(`Answer revealed in game ${gameSessionId}`);
    } catch (error) {
      logger.error('Error in reveal_answer:', error);
    }
  });

  /**
   * Mettre à jour le score
   */
  socket.on('update_score', (data: { gameSessionId: string; teamId: string; delta: number }) => {
    try {
      const { gameSessionId, teamId, delta } = data;

      const newScore = gameManager.updateTeamScore(gameSessionId, teamId, delta);
      if (newScore === null) {
        socket.emit('error', { message: 'Failed to update score' });
        return;
      }

      gameManager.updateRankings(gameSessionId);

      const leaderboard = gameManager.getLeaderboard(gameSessionId);

      // Diffuser le nouveau classement
      socket.to(gameSessionId).emit('score_update', {
        teamId,
        score: newScore,
        delta,
      });

      socket.to(gameSessionId).emit('leaderboard_update', { leaderboard });

      logger.info(`Score updated: team ${teamId}, delta ${delta}, new score ${newScore}`);
    } catch (error) {
      logger.error('Error in update_score:', error);
    }
  });

  /**
   * Changer l'état du jeu
   */
  socket.on('change_state', (data: { gameSessionId: string; state: GameState }) => {
    try {
      const { gameSessionId, state } = data;

      gameManager.updateGameState(gameSessionId, state);

      socket.to(gameSessionId).emit('game_state_update', { state });

      logger.info(`Game state changed: ${gameSessionId} -> ${state}`);
    } catch (error) {
      logger.error('Error in change_state:', error);
    }
  });

  /**
   * Reset global
   */
  socket.on('reset', (data: { gameSessionId: string; scope: 'buzzers' | 'answers' | 'all' }) => {
    try {
      const { gameSessionId, scope } = data;

      if (scope === 'buzzers' || scope === 'all') {
        gameManager.resetBuzzers(gameSessionId);
      }

      if (scope === 'answers' || scope === 'all') {
        gameManager.resetAnswers(gameSessionId);
      }

      socket.to(gameSessionId).emit('reset', { scope });

      logger.info(`Reset ${scope} in game ${gameSessionId}`);
    } catch (error) {
      logger.error('Error in reset:', error);
    }
  });
}
