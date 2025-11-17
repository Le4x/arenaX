/**
 * Types relatifs aux équipes et joueurs
 */

export interface Team {
  id: string;
  name: string;
  color: string;
  avatar?: string;
  gameSessionId: string;
  score: number;
  rank: number;
  isConnected: boolean;
  joinedAt: Date;
  lastSeenAt: Date;
}

export interface TeamScore {
  teamId: string;
  teamName: string;
  score: number;
  rank: number;
  correctAnswers: number;
  wrongAnswers: number;
  buzzerWins: number;
  averageResponseTime: number; // en ms
}

export interface LeaderboardEntry {
  rank: number;
  teamId: string;
  teamName: string;
  score: number;
  change: number; // +1, -1, 0 pour les animations
  color: string;
  avatar?: string;
}

export const TEAM_COLORS = [
  '#FF6B6B', // Rouge
  '#4ECDC4', // Turquoise
  '#FFD93D', // Jaune
  '#6BCB77', // Vert
  '#9D4EDD', // Violet
  '#FF8C42', // Orange
  '#00B4D8', // Bleu ciel
  '#EF476F', // Rose
  '#06FFA5', // Vert menthe
  '#FFB703', // Ambre
] as const;

export type TeamColor = (typeof TEAM_COLORS)[number];
