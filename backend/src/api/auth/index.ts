/**
 * Authentication Routes
 */

import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getPgPool, getSqliteDb } from '../../db';
import { AppError } from '../../middleware/error-handler';
import { authenticate } from '../../middleware/auth';
import { logger } from '../../utils/logger';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(50),
  password: z.string().min(8).max(100),
  displayName: z.string().min(1).max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/**
 * POST /api/auth/register
 * Créer un nouveau compte
 */
router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    // Insert user
    const pool = process.env.DATABASE_URL ? getPgPool() : null;

    let userId: string;

    if (pool) {
      const result = await pool.query(
        `INSERT INTO users (email, username, password_hash, display_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [data.email, data.username, passwordHash, data.displayName || data.username]
      );
      userId = result.rows[0].id;
    } else {
      const sqlite = getSqliteDb();
      const stmt = sqlite.prepare(`
        INSERT INTO users (id, email, username, password_hash, display_name)
        VALUES (lower(hex(randomblob(16))), ?, ?, ?, ?)
      `);
      const info = stmt.run(data.email, data.username, passwordHash, data.displayName || data.username);
      userId = sqlite.prepare('SELECT last_insert_rowid() as id').get() as any;
    }

    // Generate JWT
    // @ts-ignore - Type overload mismatch but call is valid
    const token = jwt.sign(
      {
        id: userId,
        email: data.email,
        role: 'user',
        isPremium: false,
      },
      process.env.JWT_SECRET!,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as string }
    );

    logger.info(`User registered: ${data.email}`);

    res.status(201).json({
      user: {
        id: userId,
        email: data.email,
        username: data.username,
        displayName: data.displayName || data.username,
        role: 'user',
        isPremium: false,
      },
      token,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(new AppError(400, 'Validation error'));
    }
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Se connecter
 */
router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    // Find user
    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    let user: any;

    if (pool) {
      const result = await pool.query(
        'SELECT * FROM users WHERE email = $1',
        [data.email]
      );
      user = result.rows[0];
    } else {
      const sqlite = getSqliteDb();
      user = sqlite.prepare('SELECT * FROM users WHERE email = ?').get(data.email);
    }

    if (!user) {
      throw new AppError(401, 'Invalid credentials');
    }

    // Verify password
    const valid = await bcrypt.compare(data.password, user.password_hash);
    if (!valid) {
      throw new AppError(401, 'Invalid credentials');
    }

    // Update last login
    if (pool) {
      await pool.query(
        'UPDATE users SET last_login_at = NOW() WHERE id = $1',
        [user.id]
      );
    } else {
      const sqlite = getSqliteDb();
      sqlite.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(user.id);
    }

    // Generate JWT
    // @ts-ignore - Type overload mismatch but call is valid
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        isPremium: !!user.is_premium,
      },
      process.env.JWT_SECRET!,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as string }
    );

    logger.info(`User logged in: ${data.email}`);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        avatar: user.avatar,
        role: user.role,
        isPremium: !!user.is_premium,
      },
      token,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(new AppError(400, 'Validation error'));
    }
    next(error);
  }
});

/**
 * GET /api/auth/me
 * Récupérer l'utilisateur connecté
 */
router.get('/me', authenticate, async (req: any, res, next) => {
  try {
    const userId = req.user.id;

    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    let user: any;

    if (pool) {
      const result = await pool.query(
        'SELECT id, email, username, display_name, avatar, role, is_premium FROM users WHERE id = $1',
        [userId]
      );
      user = result.rows[0];
    } else {
      const sqlite = getSqliteDb();
      user = sqlite.prepare(
        'SELECT id, email, username, display_name, avatar, role, is_premium FROM users WHERE id = ?'
      ).get(userId);
    }

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        avatar: user.avatar,
        role: user.role,
        isPremium: !!user.is_premium,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
