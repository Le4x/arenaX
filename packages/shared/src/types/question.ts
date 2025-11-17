/**
 * Types relatifs aux questions et quiz
 */

import { QuestionType } from './game';

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  text: string;
  image?: string;
  audio?: string;
  duration: number; // en secondes
  points: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  options?: QuestionOption[]; // Pour MCQ
  correctAnswer?: string | number; // Pour TEXT et MCQ
  acceptedAnswers?: string[]; // Variantes acceptées pour TEXT
  metadata?: QuestionMetadata;
}

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface QuestionMetadata {
  artist?: string;
  album?: string;
  year?: number;
  genre?: string;
  audioStartTime?: number; // en secondes, pour blind test
  audioEndTime?: number;
  waveformData?: number[]; // Pour visualisation
}

export interface Quiz {
  id: string;
  name: string;
  description: string;
  coverImage?: string;
  authorId: string;
  questions: Question[];
  createdAt: Date;
  updatedAt: Date;
  isPublic: boolean;
  isPremium: boolean;
  tags: string[];
  playCount: number;
  rating?: number;
}

export interface QuizCategory {
  id: string;
  name: string;
  icon: string;
  quizCount: number;
}
