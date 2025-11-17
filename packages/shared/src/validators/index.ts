/**
 * Validateurs Zod pour validation des données
 */

import { z } from 'zod';
import { PATTERNS, LIMITS } from '../constants';
import { GameMode, QuestionType, GameState } from '../types';

// Validateurs de base
export const emailValidator = z.string().regex(PATTERNS.EMAIL, 'Email invalide');
export const usernameValidator = z.string().regex(PATTERNS.USERNAME, 'Username invalide');
export const pinValidator = z.string().regex(PATTERNS.PIN, 'PIN invalide');
export const teamNameValidator = z.string().min(1).max(30);

// Validateur de création de partie
export const createGameSchema = z.object({
  name: z.string().min(1).max(100),
  mode: z.nativeEnum(GameMode),
  maxTeams: z.number().min(2).max(LIMITS.MAX_TEAMS_PREMIUM),
  areFileId: z.string().optional(),
  settings: z.object({
    allowLateJoin: z.boolean().default(true),
    showLeaderboardBetweenQuestions: z.boolean().default(true),
    questionTimeLimit: z.number().min(5).max(300).default(30),
    buzzerTimeLimit: z.number().min(5).max(60).default(15),
    pointsPerCorrectAnswer: z.number().min(0).default(100),
    penaltyForWrongAnswer: z.number().default(0),
    enableAudio: z.boolean().default(true),
    enableImages: z.boolean().default(true),
    theme: z.enum(['default', 'evoludream']).default('evoludream'),
    autoAdvance: z.boolean().default(false),
  }),
});

// Validateur de join game
export const joinGameSchema = z.object({
  pin: pinValidator,
  teamName: teamNameValidator,
  color: z.string().optional(),
  avatar: z.string().optional(),
});

// Validateur de question
export const questionSchema = z.object({
  type: z.nativeEnum(QuestionType),
  title: z.string().min(1).max(200),
  text: z.string().min(1).max(1000),
  image: z.string().optional(),
  audio: z.string().optional(),
  duration: z.number().min(LIMITS.MIN_QUESTION_DURATION).max(LIMITS.MAX_QUESTION_DURATION),
  points: z.number().min(0),
  category: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        isCorrect: z.boolean(),
      })
    )
    .optional(),
  correctAnswer: z.union([z.string(), z.number()]).optional(),
  acceptedAnswers: z.array(z.string()).optional(),
  metadata: z.any().optional(),
});

// Validateur de quiz
export const quizSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500),
  coverImage: z.string().optional(),
  questions: z.array(questionSchema).min(1).max(LIMITS.MAX_QUIZ_QUESTIONS),
  isPublic: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
});

// Validateur de réponse
export const answerSchema = z.object({
  questionId: z.string(),
  teamId: z.string(),
  answer: z.union([z.string(), z.number()]),
  timestamp: z.number(),
});

// Validateur de marketplace item
export const marketplaceItemSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().min(10).max(1000),
  coverImage: z.string(),
  price: z.number().min(0),
  category: z.string(),
  tags: z.array(z.string()),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  previewImages: z.array(z.string()).max(5),
});

// Validateur de user registration
export const userRegistrationSchema = z.object({
  email: emailValidator,
  username: usernameValidator,
  password: z.string().min(8).max(100),
  displayName: z.string().min(1).max(50).optional(),
});

// Validateur de user login
export const userLoginSchema = z.object({
  email: emailValidator,
  password: z.string().min(1),
});

// Types inférés
export type CreateGameInput = z.infer<typeof createGameSchema>;
export type JoinGameInput = z.infer<typeof joinGameSchema>;
export type QuestionInput = z.infer<typeof questionSchema>;
export type QuizInput = z.infer<typeof quizSchema>;
export type AnswerInput = z.infer<typeof answerSchema>;
export type MarketplaceItemInput = z.infer<typeof marketplaceItemSchema>;
export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>;
export type UserLoginInput = z.infer<typeof userLoginSchema>;
