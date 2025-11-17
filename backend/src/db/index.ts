/**
 * Database Connection Manager
 */

import { Pool } from 'pg';
import Database from 'better-sqlite3';
import { logger } from '../utils/logger';

// PostgreSQL (pour mode online)
let pgPool: Pool | null = null;

export const connectDatabase = async () => {
  if (process.env.DATABASE_URL) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    try {
      await pgPool.query('SELECT NOW()');
      logger.info('PostgreSQL connected');
    } catch (error) {
      logger.error('Failed to connect to PostgreSQL:', error);
      throw error;
    }
  }
};

export const getPgPool = () => {
  if (!pgPool) {
    throw new Error('PostgreSQL not connected');
  }
  return pgPool;
};

// SQLite (pour mode offline)
let sqliteDb: Database.Database | null = null;

export const getSqliteDb = () => {
  if (!sqliteDb) {
    const dbPath = process.env.SQLITE_PATH || './data/arena.db';
    sqliteDb = new Database(dbPath);
    sqliteDb.pragma('journal_mode = WAL');
    sqliteDb.pragma('foreign_keys = ON');
    logger.info(`SQLite database opened: ${dbPath}`);
  }
  return sqliteDb;
};

export const closeDatabases = async () => {
  if (pgPool) {
    await pgPool.end();
    logger.info('PostgreSQL connection closed');
  }
  if (sqliteDb) {
    sqliteDb.close();
    logger.info('SQLite database closed');
  }
};
