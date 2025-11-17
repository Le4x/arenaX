/**
 * Database Migration Script
 */

import fs from 'fs';
import path from 'path';
import { getPgPool, getSqliteDb } from './index';
import { logger } from '../utils/logger';

async function runMigrations() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  // Adapt schema for SQLite
  const sqliteSchema = schema
    .replace(/UUID/g, 'TEXT')
    .replace(/SERIAL/g, 'INTEGER')
    .replace(/JSONB/g, 'TEXT')
    .replace(/TEXT\[\]/g, 'TEXT')
    .replace(/gen_random_uuid\(\)/g, "lower(hex(randomblob(16)))")
    .replace(/CURRENT_TIMESTAMP/g, "datetime('now')")
    .replace(/DECIMAL\(3, 2\)/g, 'REAL')
    .replace(/BOOLEAN/g, 'INTEGER');

  try {
    // Run PostgreSQL migrations
    if (process.env.DATABASE_URL) {
      const pool = getPgPool();
      await pool.query(schema);
      logger.info('PostgreSQL migrations completed');
    }

    // Run SQLite migrations
    const sqlite = getSqliteDb();
    sqlite.exec(sqliteSchema);
    logger.info('SQLite migrations completed');

    process.exit(0);
  } catch (error) {
    logger.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();
