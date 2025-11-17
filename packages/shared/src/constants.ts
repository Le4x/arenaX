/**
 * Constantes globales de l'application Arena Live
 */

// Limites du système
export const LIMITS = {
  MAX_TEAMS_FREE: 10,
  MAX_TEAMS_PREMIUM: 60,
  MAX_TEAMS_ABSOLUTE: 250, // Limite technique WebSocket
  MAX_QUESTION_DURATION: 300, // 5 minutes
  MIN_QUESTION_DURATION: 5, // 5 secondes
  MAX_BUZZER_DURATION: 60,
  MAX_QUIZ_QUESTIONS: 100,
  MAX_FILE_SIZE_MB: 100,
  MAX_AUDIO_SIZE_MB: 50,
  MAX_IMAGE_SIZE_MB: 10,
  PIN_LENGTH: 6,
  SESSION_TIMEOUT_MS: 3600000, // 1 heure
} as const;

// Durées et timeouts
export const TIMEOUTS = {
  WEBSOCKET_PING_INTERVAL: 30000, // 30s
  WEBSOCKET_PONG_TIMEOUT: 5000, // 5s
  PRESENCE_CHECK_INTERVAL: 10000, // 10s
  AUTO_SAVE_INTERVAL: 5000, // 5s
  RECONNECT_DELAY: 2000, // 2s
  MAX_RECONNECT_ATTEMPTS: 5,
} as const;

// Points et scores
export const SCORING = {
  DEFAULT_POINTS_CORRECT: 100,
  DEFAULT_POINTS_BUZZER_BONUS: 50,
  DEFAULT_PENALTY_WRONG: -25,
  SPEED_BONUS_MAX: 50, // Points bonus pour rapidité
  STREAK_MULTIPLIER: 1.5, // Multiplicateur pour série de bonnes réponses
} as const;

// Thème EvoluDream
export const THEME = {
  PRIMARY_VIOLET: '#9D4EDD',
  PRIMARY_GOLD: '#FFD700',
  SECONDARY_DARK: '#1A1A2E',
  SECONDARY_LIGHT: '#F5F5F5',
  SUCCESS: '#6BCB77',
  ERROR: '#FF6B6B',
  WARNING: '#FFD93D',
  INFO: '#4ECDC4',
} as const;

// WebSocket URLs
export const WS_URLS = {
  DEVELOPMENT: 'ws://localhost:3001',
  PRODUCTION: 'wss://arena.evoludream.com',
} as const;

// API URLs
export const API_URLS = {
  DEVELOPMENT: 'http://localhost:3000',
  PRODUCTION: 'https://api.arena.evoludream.com',
} as const;

// Stripe
export const STRIPE_PRICE_IDS = {
  PREMIUM_MONTHLY: process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID || '',
  PREMIUM_YEARLY: process.env.STRIPE_PREMIUM_YEARLY_PRICE_ID || '',
} as const;

// File extensions
export const FILE_EXTENSIONS = {
  ARE: '.are',
  AUDIO: ['.mp3', '.wav', '.ogg', '.m4a'],
  IMAGE: ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
  VIDEO: ['.mp4', '.webm'],
} as const;

// Versions
export const VERSIONS = {
  ARE_FORMAT: '1.0.0',
  API: '1.0.0',
  WS_PROTOCOL: '1.0.0',
} as const;

// Regex patterns
export const PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  USERNAME: /^[a-zA-Z0-9_-]{3,20}$/,
  PIN: /^[0-9]{6}$/,
  TEAM_NAME: /^.{1,30}$/,
} as const;
