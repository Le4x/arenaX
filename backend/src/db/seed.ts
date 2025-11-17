/**
 * Database Seeding Script
 * Crée des données de test pour le développement
 */

import bcrypt from 'bcrypt';
import { getPgPool, getSqliteDb } from './index';
import { logger } from '../utils/logger';

async function seed() {
  try {
    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    const sqlite = !pool ? getSqliteDb() : null;

    // Seed users
    const passwordHash = await bcrypt.hash('password123', 10);

    const users = [
      {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'admin@arena.com',
        username: 'admin',
        password_hash: passwordHash,
        display_name: 'Admin Arena',
        role: 'admin',
        is_premium: true,
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        email: 'user@arena.com',
        username: 'testuser',
        password_hash: passwordHash,
        display_name: 'Test User',
        role: 'user',
        is_premium: false,
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440002',
        email: 'premium@arena.com',
        username: 'premiumuser',
        password_hash: passwordHash,
        display_name: 'Premium User',
        role: 'premium',
        is_premium: true,
      },
    ];

    if (pool) {
      for (const user of users) {
        await pool.query(
          `INSERT INTO users (id, email, username, password_hash, display_name, role, is_premium)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (email) DO NOTHING`,
          [user.id, user.email, user.username, user.password_hash, user.display_name, user.role, user.is_premium]
        );
      }
    } else if (sqlite) {
      const stmt = sqlite.prepare(`
        INSERT OR IGNORE INTO users (id, email, username, password_hash, display_name, role, is_premium)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const user of users) {
        stmt.run(user.id, user.email, user.username, user.password_hash, user.display_name, user.role, user.is_premium ? 1 : 0);
      }
    }

    logger.info('Database seeded successfully');
    logger.info('Test credentials:');
    logger.info('  Admin: admin@arena.com / password123');
    logger.info('  User: user@arena.com / password123');
    logger.info('  Premium: premium@arena.com / password123');

    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
