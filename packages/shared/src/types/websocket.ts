/**
 * Types relatifs aux messages WebSocket
 */

import { GameState, QuestionType } from './game';
import { LeaderboardEntry, Team } from './team';
import { Question } from './question';

export enum WSMessageType {
  // Connexion
  JOIN_GAME = 'join_game',
  TEAM_JOINED = 'team_joined',
  TEAM_LEFT = 'team_left',

  // Host/Régie
  HOST_CONNECTED = 'host_connected',
  HOST_DISCONNECTED = 'host_disconnected',

  // État du jeu
  GAME_STATE_UPDATE = 'game_state_update',
  QUESTION_START = 'question_start',
  QUESTION_END = 'question_end',
  QUESTION_REVEAL = 'question_reveal',

  // Actions joueurs
  BUZZER_PRESSED = 'buzzer_pressed',
  BUZZER_FIRST = 'buzzer_first',
  ANSWER_SUBMITTED = 'answer_submitted',

  // Scores
  SCORE_UPDATE = 'score_update',
  LEADERBOARD_UPDATE = 'leaderboard_update',

  // Écran
  SCREEN_UPDATE = 'screen_update',

  // Système
  PING = 'ping',
  PONG = 'pong',
  ERROR = 'error',
  RESET = 'reset',
}

export interface WSMessage<T = any> {
  type: WSMessageType;
  payload: T;
  timestamp: number;
  gameSessionId?: string;
}

// Payloads spécifiques

export interface JoinGamePayload {
  pin: string;
  teamName: string;
  color?: string;
  avatar?: string;
}

export interface TeamJoinedPayload {
  team: Team;
  totalTeams: number;
}

export interface GameStateUpdatePayload {
  state: GameState;
  currentQuestionIndex: number;
  totalQuestions: number;
}

export interface QuestionStartPayload {
  question: Omit<Question, 'correctAnswer' | 'acceptedAnswers'>;
  index: number;
  total: number;
  duration: number;
  endsAt: number; // timestamp
}

export interface QuestionEndPayload {
  questionId: string;
  correctAnswer: string | number;
  teamAnswers: {
    teamId: string;
    answer: string | number;
    isCorrect: boolean;
    points: number;
  }[];
}

export interface BuzzerPressedPayload {
  teamId: string;
  teamName: string;
  timestamp: number;
}

export interface BuzzerFirstPayload {
  teamId: string;
  teamName: string;
  teamColor: string;
}

export interface AnswerSubmittedPayload {
  teamId: string;
  questionId: string;
  answer: string | number;
  timestamp: number;
}

export interface ScoreUpdatePayload {
  teamId: string;
  score: number;
  delta: number;
  reason: string;
}

export interface LeaderboardUpdatePayload {
  leaderboard: LeaderboardEntry[];
}

export interface ScreenUpdatePayload {
  content: 'question' | 'leaderboard' | 'waiting' | 'finale';
  data: any;
}

export interface ErrorPayload {
  code: string;
  message: string;
}

export interface ResetPayload {
  scope: 'buzzers' | 'answers' | 'all';
}
