/**
 * Types relatifs aux utilisateurs et authentification
 */

export enum UserRole {
  USER = 'user',
  PREMIUM = 'premium',
  ADMIN = 'admin',
}

export interface User {
  id: string;
  email: string;
  username: string;
  displayName?: string;
  avatar?: string;
  role: UserRole;
  isPremium: boolean;
  createdAt: Date;
  lastLoginAt: Date;
  stripeCustomerId?: string;
}

export interface UserProfile {
  userId: string;
  bio?: string;
  website?: string;
  twitter?: string;
  totalQuizzes: number;
  totalGames: number;
  totalPlays: number;
  followers: number;
  following: number;
  achievements: Achievement[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
