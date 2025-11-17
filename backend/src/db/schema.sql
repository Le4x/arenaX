-- Arena Live 1.0 - Database Schema
-- Compatible PostgreSQL et SQLite avec adaptations mineures

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100),
  avatar TEXT,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'premium', 'admin')),
  is_premium BOOLEAN DEFAULT FALSE,
  stripe_customer_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tier VARCHAR(20) NOT NULL CHECK (tier IN ('free', 'premium', 'enterprise')),
  status VARCHAR(20) NOT NULL CHECK (status IN ('active', 'past_due', 'canceled', 'trialing')),
  stripe_subscription_id VARCHAR(255),
  current_period_start TIMESTAMP NOT NULL,
  current_period_end TIMESTAMP NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);

-- Quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  cover_image TEXT,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_public BOOLEAN DEFAULT FALSE,
  is_premium BOOLEAN DEFAULT FALSE,
  play_count INTEGER DEFAULT 0,
  rating DECIMAL(3, 2),
  tags TEXT[], -- JSON array for SQLite
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_quizzes_author_id ON quizzes(author_id);
CREATE INDEX idx_quizzes_is_public ON quizzes(is_public);
CREATE INDEX idx_quizzes_created_at ON quizzes(created_at DESC);

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('mcq', 'buzzer', 'text', 'blind_test', 'finale')),
  title VARCHAR(200) NOT NULL,
  text TEXT NOT NULL,
  image TEXT,
  audio TEXT,
  duration INTEGER NOT NULL DEFAULT 30,
  points INTEGER NOT NULL DEFAULT 100,
  category VARCHAR(50),
  difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard')),
  options JSONB, -- JSON for SQLite
  correct_answer TEXT,
  accepted_answers TEXT[], -- JSON array for SQLite
  metadata JSONB, -- JSON for SQLite
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_questions_quiz_id ON questions(quiz_id);
CREATE INDEX idx_questions_order ON questions(quiz_id, order_index);

-- Game Sessions table
CREATE TABLE IF NOT EXISTS game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin VARCHAR(6) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  mode VARCHAR(20) NOT NULL CHECK (mode IN ('offline', 'online')),
  state VARCHAR(30) NOT NULL CHECK (state IN ('lobby', 'waiting', 'question_active', 'question_reveal', 'scoreboard', 'finale', 'finished')),
  current_question_index INTEGER DEFAULT 0,
  max_teams INTEGER DEFAULT 10,
  host_id UUID NOT NULL REFERENCES users(id),
  quiz_id UUID REFERENCES quizzes(id),
  settings JSONB NOT NULL, -- JSON for SQLite
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP,
  finished_at TIMESTAMP
);

CREATE INDEX idx_game_sessions_pin ON game_sessions(pin);
CREATE INDEX idx_game_sessions_host_id ON game_sessions(host_id);
CREATE INDEX idx_game_sessions_state ON game_sessions(state);

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  name VARCHAR(30) NOT NULL,
  color VARCHAR(7) NOT NULL,
  avatar TEXT,
  score INTEGER DEFAULT 0,
  rank INTEGER DEFAULT 1,
  is_connected BOOLEAN DEFAULT TRUE,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_teams_game_session_id ON teams(game_session_id);
CREATE INDEX idx_teams_score ON teams(game_session_id, score DESC);

-- Team Answers table
CREATE TABLE IF NOT EXISTS team_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  game_session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  is_correct BOOLEAN,
  points INTEGER DEFAULT 0,
  answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  response_time_ms INTEGER
);

CREATE INDEX idx_team_answers_team_id ON team_answers(team_id);
CREATE INDEX idx_team_answers_question_id ON team_answers(question_id);
CREATE INDEX idx_team_answers_game_session_id ON team_answers(game_session_id);

-- Buzzer Presses table
CREATE TABLE IF NOT EXISTS buzzer_presses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  game_session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  pressed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_first BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_buzzer_presses_game_session_id ON buzzer_presses(game_session_id);
CREATE INDEX idx_buzzer_presses_question_id ON buzzer_presses(question_id);
CREATE INDEX idx_buzzer_presses_pressed_at ON buzzer_presses(pressed_at);

-- Marketplace Items table
CREATE TABLE IF NOT EXISTS marketplace_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  cover_image TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0, -- en centimes
  currency VARCHAR(3) DEFAULT 'EUR',
  category VARCHAR(50),
  tags TEXT[], -- JSON array for SQLite
  question_count INTEGER NOT NULL,
  duration INTEGER, -- en minutes
  difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard')),
  rating DECIMAL(3, 2),
  review_count INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  is_premium_only BOOLEAN DEFAULT FALSE,
  preview_images TEXT[], -- JSON array for SQLite
  status VARCHAR(20) DEFAULT 'published' CHECK (status IN ('draft', 'published', 'suspended')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_marketplace_items_author_id ON marketplace_items(author_id);
CREATE INDEX idx_marketplace_items_status ON marketplace_items(status);
CREATE INDEX idx_marketplace_items_category ON marketplace_items(category);
CREATE INDEX idx_marketplace_items_created_at ON marketplace_items(created_at DESC);

-- Marketplace Purchases table
CREATE TABLE IF NOT EXISTS marketplace_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  item_id UUID NOT NULL REFERENCES marketplace_items(id),
  price INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'EUR',
  stripe_payment_intent_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'refunded')),
  purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  download_url TEXT,
  expires_at TIMESTAMP
);

CREATE INDEX idx_marketplace_purchases_user_id ON marketplace_purchases(user_id);
CREATE INDEX idx_marketplace_purchases_item_id ON marketplace_purchases(item_id);

-- Marketplace Reviews table
CREATE TABLE IF NOT EXISTS marketplace_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES marketplace_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  helpful INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_marketplace_reviews_item_id ON marketplace_reviews(item_id);
CREATE INDEX idx_marketplace_reviews_user_id ON marketplace_reviews(user_id);

-- Game Stats table (pour analytics)
CREATE TABLE IF NOT EXISTS game_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  total_teams INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  total_duration_seconds INTEGER NOT NULL,
  average_response_time_ms INTEGER,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_game_stats_game_session_id ON game_stats(game_session_id);
CREATE INDEX idx_game_stats_created_at ON game_stats(created_at DESC);
