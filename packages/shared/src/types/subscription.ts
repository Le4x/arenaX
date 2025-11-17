/**
 * Types relatifs aux abonnements et monétisation
 */

export enum SubscriptionTier {
  FREE = 'free',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise',
}

export enum SubscriptionStatus {
  ACTIVE = 'active',
  PAST_DUE = 'past_due',
  CANCELED = 'canceled',
  TRIALING = 'trialing',
}

export interface Subscription {
  id: string;
  userId: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  stripeSubscriptionId: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionTier;
  name: string;
  description: string;
  price: number; // en centimes
  currency: string;
  interval: 'month' | 'year';
  features: SubscriptionFeature[];
  stripePriceId: string;
  isPopular?: boolean;
}

export interface SubscriptionFeature {
  name: string;
  description: string;
  included: boolean;
  limit?: number;
}

export const FREE_PLAN_LIMITS = {
  maxTeamsPerGame: 10,
  gamesPerDay: 1,
  customAudio: false,
  customImages: false,
  finaleMode: false,
  cloudSave: false,
  stats: false,
  maxQuizzesCreated: 3,
  maxQuestionsPerQuiz: 20,
  adsEnabled: true,
} as const;

export const PREMIUM_PLAN_LIMITS = {
  maxTeamsPerGame: 60,
  gamesPerDay: -1, // illimité
  customAudio: true,
  customImages: true,
  finaleMode: true,
  cloudSave: true,
  stats: true,
  maxQuizzesCreated: -1, // illimité
  maxQuestionsPerQuiz: -1, // illimité
  adsEnabled: false,
  prioritySupport: true,
} as const;

export type PlanLimits = typeof FREE_PLAN_LIMITS | typeof PREMIUM_PLAN_LIMITS;
