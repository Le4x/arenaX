/**
 * Types relatifs aux parties et sessions de jeu
 */

export enum GameMode {
  OFFLINE = 'offline',
  ONLINE = 'online',
}

export enum GameState {
  LOBBY = 'lobby',
  WAITING = 'waiting',
  QUESTION_ACTIVE = 'question_active',
  QUESTION_REVEAL = 'question_reveal',
  SCOREBOARD = 'scoreboard',
  FINALE = 'finale',
  FINISHED = 'finished',
}

export enum QuestionType {
  MCQ = 'mcq', // Choix multiples
  BUZZER = 'buzzer', // Premier à buzzer
  TEXT = 'text', // Réponse texte libre
  BLIND_TEST = 'blind_test', // Reconnaissance audio
  FINALE = 'finale', // Question finale avec mise
}

export interface GameSession {
  id: string;
  pin: string;
  name: string;
  mode: GameMode;
  state: GameState;
  currentQuestionIndex: number;
  maxTeams: number;
  createdAt: Date;
  startedAt?: Date;
  finishedAt?: Date;
  hostId: string;
  areFileId?: string;
  settings: GameSettings;
}

export interface GameSettings {
  maxTeams: number;
  allowLateJoin: boolean;
  showLeaderboardBetweenQuestions: boolean;
  questionTimeLimit: number; // en secondes
  buzzerTimeLimit: number;
  pointsPerCorrectAnswer: number;
  penaltyForWrongAnswer: number;
  enableAudio: boolean;
  enableImages: boolean;
  theme: 'default' | 'evoludream';
  autoAdvance: boolean;
}

export interface QuestionState {
  questionId: string;
  startedAt: Date;
  endsAt: Date;
  isActive: boolean;
  revealed: boolean;
  buzzerWinnerId?: string;
  answers: Map<string, TeamAnswer>;
}

export interface TeamAnswer {
  teamId: string;
  answer: string | number;
  answeredAt: Date;
  isCorrect?: boolean;
  points?: number;
}

export interface GameStats {
  totalGames: number;
  totalPlayers: number;
  averagePlayersPerGame: number;
  popularQuestions: string[];
  totalPlayTime: number; // en minutes
}
