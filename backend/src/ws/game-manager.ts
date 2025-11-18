/**
 * Game Manager - Gère toutes les sessions de jeu en temps réel
 */

import type { Server as SocketIOServer, Socket } from 'socket.io';
import type {
  GameSession,
  Team,
  Question,
  GameState,
  QuestionState,
  WSMessage,
  TeamAnswer,
} from '@arena/shared';
import { LIMITS, TIMEOUTS, WSMessageType } from '@arena/shared';
import { logger } from '../utils/logger';

interface ActiveGame {
  session: GameSession;
  teams: Map<string, Team>;
  hostSocketId: string;
  questionState: QuestionState | null;
  buzzerOrder: string[]; // IDs des équipes dans l'ordre des buzzers
  answers: Map<string, TeamAnswer>;
  lastActivity: Date;
}

interface SocketData {
  gameSessionId?: string;
  teamId?: string;
  isHost?: boolean;
}

export class GameManager {
  private games = new Map<string, ActiveGame>();
  private socketToGame = new Map<string, string>(); // socketId -> gameSessionId
  private io: SocketIOServer | null = null;

  setIO(io: SocketIOServer) {
    this.io = io;
  }

  /**
   * Crée une nouvelle session de jeu
   */
  createGame(session: GameSession, hostSocketId: string): ActiveGame {
    const game: ActiveGame = {
      session,
      teams: new Map(),
      hostSocketId,
      questionState: null,
      buzzerOrder: [],
      answers: new Map(),
      lastActivity: new Date(),
    };

    this.games.set(session.id, game);
    this.socketToGame.set(hostSocketId, session.id);

    logger.info(`Game created: ${session.id} (PIN: ${session.pin})`);
    return game;
  }

  /**
   * Récupère une partie par son ID
   */
  getGame(gameSessionId: string): ActiveGame | undefined {
    return this.games.get(gameSessionId);
  }

  /**
   * Récupère une partie par son PIN
   */
  getGameByPin(pin: string): ActiveGame | undefined {
    return Array.from(this.games.values()).find(game => game.session.pin === pin);
  }

  /**
   * Ajoute une équipe à une partie
   */
  addTeam(gameSessionId: string, team: Team, socketId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game) return false;

    // Vérifie la limite d'équipes
    if (game.teams.size >= game.session.maxTeams) {
      return false;
    }

    game.teams.set(team.id, team);
    this.socketToGame.set(socketId, gameSessionId);
    game.lastActivity = new Date();

    logger.info(`Team joined: ${team.name} (${team.id}) in game ${gameSessionId}`);
    return true;
  }

  /**
   * Supprime une équipe
   */
  removeTeam(gameSessionId: string, teamId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game) return false;

    const removed = game.teams.delete(teamId);
    if (removed) {
      logger.info(`Team left: ${teamId} from game ${gameSessionId}`);
    }
    return removed;
  }

  /**
   * Met à jour l'état de la partie
   */
  updateGameState(gameSessionId: string, state: GameState): boolean {
    const game = this.games.get(gameSessionId);
    if (!game) return false;

    game.session.state = state;
    game.lastActivity = new Date();

    logger.info(`Game state updated: ${gameSessionId} -> ${state}`);
    return true;
  }

  /**
   * Démarre une question
   */
  startQuestion(
    gameSessionId: string,
    question: Question,
    duration: number
  ): QuestionState | null {
    const game = this.games.get(gameSessionId);
    if (!game) return null;

    const now = new Date();
    const questionState: QuestionState = {
      questionId: question.id,
      startedAt: now,
      endsAt: new Date(now.getTime() + duration * 1000),
      isActive: true,
      revealed: false,
      answers: new Map(),
    };

    game.questionState = questionState;
    game.buzzerOrder = [];
    game.answers.clear();
    game.lastActivity = new Date();

    logger.info(`Question started: ${question.id} in game ${gameSessionId}`);
    return questionState;
  }

  /**
   * Termine une question
   */
  endQuestion(gameSessionId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game || !game.questionState) return false;

    game.questionState.isActive = false;
    game.lastActivity = new Date();

    logger.info(`Question ended: ${game.questionState.questionId} in game ${gameSessionId}`);
    return true;
  }

  /**
   * Révèle la réponse
   */
  revealAnswer(gameSessionId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game || !game.questionState) return false;

    game.questionState.revealed = true;
    game.lastActivity = new Date();

    logger.info(`Answer revealed for question ${game.questionState.questionId}`);
    return true;
  }

  /**
   * Enregistre un buzzer
   */
  recordBuzzer(gameSessionId: string, teamId: string): { isFirst: boolean; position: number } {
    const game = this.games.get(gameSessionId);
    if (!game || !game.questionState || !game.questionState.isActive) {
      return { isFirst: false, position: -1 };
    }

    // Vérifie si l'équipe n'a pas déjà buzzé
    if (game.buzzerOrder.includes(teamId)) {
      return { isFirst: false, position: game.buzzerOrder.indexOf(teamId) + 1 };
    }

    game.buzzerOrder.push(teamId);
    const isFirst = game.buzzerOrder.length === 1;
    const position = game.buzzerOrder.length;

    if (isFirst) {
      game.questionState.buzzerWinnerId = teamId;
    }

    game.lastActivity = new Date();
    logger.info(`Buzzer pressed: team ${teamId}, position ${position}, first: ${isFirst}`);

    return { isFirst, position };
  }

  /**
   * Enregistre une réponse
   */
  recordAnswer(gameSessionId: string, teamId: string, answer: string | number): boolean {
    const game = this.games.get(gameSessionId);
    if (!game || !game.questionState || !game.questionState.isActive) {
      return false;
    }

    // Vérifie si l'équipe n'a pas déjà répondu
    if (game.answers.has(teamId)) {
      return false;
    }

    const teamAnswer: TeamAnswer = {
      teamId,
      answer,
      answeredAt: new Date(),
    };

    game.answers.set(teamId, teamAnswer);
    game.questionState.answers.set(teamId, teamAnswer);
    game.lastActivity = new Date();

    logger.info(`Answer recorded: team ${teamId}, answer: ${answer}`);
    return true;
  }

  /**
   * Met à jour le score d'une équipe
   */
  updateTeamScore(gameSessionId: string, teamId: string, delta: number): number | null {
    const game = this.games.get(gameSessionId);
    if (!game) return null;

    const team = game.teams.get(teamId);
    if (!team) return null;

    team.score += delta;
    game.lastActivity = new Date();

    logger.info(`Score updated: team ${teamId}, delta: ${delta}, new score: ${team.score}`);
    return team.score;
  }

  /**
   * Calcule et met à jour les classements
   */
  updateRankings(gameSessionId: string): void {
    const game = this.games.get(gameSessionId);
    if (!game) return;

    const teams = Array.from(game.teams.values()).sort((a, b) => b.score - a.score);

    teams.forEach((team, index) => {
      team.rank = index + 1;
    });

    game.lastActivity = new Date();
  }

  /**
   * Récupère le classement
   */
  getLeaderboard(gameSessionId: string) {
    const game = this.games.get(gameSessionId);
    if (!game) return [];

    return Array.from(game.teams.values())
      .sort((a, b) => b.score - a.score)
      .map((team, index) => ({
        rank: index + 1,
        teamId: team.id,
        teamName: team.name,
        score: team.score,
        change: team.rank - (index + 1), // Changement de position
        color: team.color,
        avatar: team.avatar,
      }));
  }

  /**
   * Réinitialise les buzzers
   */
  resetBuzzers(gameSessionId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game) return false;

    game.buzzerOrder = [];
    if (game.questionState) {
      game.questionState.buzzerWinnerId = undefined;
    }

    logger.info(`Buzzers reset for game ${gameSessionId}`);
    return true;
  }

  /**
   * Réinitialise les réponses
   */
  resetAnswers(gameSessionId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game) return false;

    game.answers.clear();
    if (game.questionState) {
      game.questionState.answers.clear();
    }

    logger.info(`Answers reset for game ${gameSessionId}`);
    return true;
  }

  /**
   * Gère la déconnexion d'un socket
   */
  handleDisconnect(socketId: string): void {
    const gameSessionId = this.socketToGame.get(socketId);
    if (!gameSessionId) return;

    const game = this.games.get(gameSessionId);
    if (!game) return;

    // Si c'est l'hôte qui se déconnecte
    if (game.hostSocketId === socketId) {
      logger.warn(`Host disconnected from game ${gameSessionId}`);
      // Notifier tous les joueurs
      this.broadcast(gameSessionId, WSMessageType.HOST_DISCONNECTED, {});
      return;
    }

    // Si c'est une équipe
    const team = Array.from(game.teams.values()).find(t => {
      // On devrait avoir un mapping socket -> team
      return false; // À implémenter avec un mapping approprié
    });

    if (team) {
      team.isConnected = false;
      team.lastSeenAt = new Date();
      this.broadcast(gameSessionId, WSMessageType.TEAM_LEFT, { teamId: team.id });
    }

    this.socketToGame.delete(socketId);
  }

  /**
   * Nettoie les parties inactives
   */
  cleanupStaleGames(): void {
    const now = new Date();
    const staleThreshold = LIMITS.SESSION_TIMEOUT_MS;

    for (const [gameId, game] of this.games.entries()) {
      const inactiveDuration = now.getTime() - game.lastActivity.getTime();

      if (inactiveDuration > staleThreshold) {
        logger.info(`Cleaning up stale game: ${gameId}`);
        this.games.delete(gameId);
      }
    }
  }

  /**
   * Diffuse un message à tous les participants d'une partie
   */
  broadcast<T = any>(
    gameSessionId: string,
    type: WSMessageType,
    payload: T,
    excludeHost = false
  ): void {
    if (!this.io) return;

    const game = this.games.get(gameSessionId);
    if (!game) return;

    const message: WSMessage<T> = {
      type,
      payload,
      timestamp: Date.now(),
      gameSessionId,
    };

    // Envoie à l'hôte
    if (!excludeHost) {
      this.io.to(game.hostSocketId).emit('message', message);
    }

    // Envoie aux équipes (nécessite un mapping socket -> team)
    // À implémenter selon votre architecture de mapping
  }

  /**
   * Supprime une partie
   */
  deleteGame(gameSessionId: string): boolean {
    const game = this.games.get(gameSessionId);
    if (!game) return false;

    // Nettoie tous les mappings de sockets
    this.socketToGame.delete(game.hostSocketId);
    // Nettoyer aussi les sockets des équipes

    this.games.delete(gameSessionId);
    logger.info(`Game deleted: ${gameSessionId}`);
    return true;
  }

  /**
   * Récupère les statistiques globales
   */
  getStats() {
    return {
      totalGames: this.games.size,
      totalTeams: Array.from(this.games.values()).reduce(
        (sum, game) => sum + game.teams.size,
        0
      ),
      activeQuestions: Array.from(this.games.values()).filter(
        game => game.questionState?.isActive
      ).length,
    };
  }
}
