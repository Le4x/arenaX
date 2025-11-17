/**
 * Quizzes Routes
 */

import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { AppError } from '../../middleware/error-handler';
import { getPgPool, getSqliteDb } from '../../db';

const router = Router();

router.get('/', authenticate, async (req: any, res, next) => {
  try {
    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    const userId = req.user.id;

    if (pool) {
      const result = await pool.query(
        'SELECT * FROM quizzes WHERE author_id = $1 OR is_public = true ORDER BY created_at DESC',
        [userId]
      );
      res.json({ quizzes: result.rows });
    } else {
      const sqlite = getSqliteDb();
      const quizzes = sqlite.prepare(
        'SELECT * FROM quizzes WHERE author_id = ? OR is_public = 1 ORDER BY created_at DESC'
      ).all(userId);
      res.json({ quizzes });
    }
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, async (req: any, res, next) => {
  try {
    const { name, description, coverImage, isPublic, isPremium, tags } = req.body;
    const userId = req.user.id;

    const pool = process.env.DATABASE_URL ? getPgPool() : null;

    if (pool) {
      const result = await pool.query(
        `INSERT INTO quizzes (name, description, cover_image, author_id, is_public, is_premium, tags)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [name, description, coverImage, userId, isPublic, isPremium, tags || []]
      );
      res.status(201).json(result.rows[0]);
    } else {
      const sqlite = getSqliteDb();
      const stmt = sqlite.prepare(`
        INSERT INTO quizzes (id, name, description, cover_image, author_id, is_public, is_premium, tags)
        VALUES (lower(hex(randomblob(16))), ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(name, description, coverImage, userId, isPublic ? 1 : 0, isPremium ? 1 : 0, JSON.stringify(tags || []));
      res.status(201).json({ id: (sqlite.prepare('SELECT last_insert_rowid() as id').get() as any).id });
    }
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = process.env.DATABASE_URL ? getPgPool() : null;

    if (pool) {
      const result = await pool.query('SELECT * FROM quizzes WHERE id = $1', [id]);
      if (result.rows.length === 0) throw new AppError(404, 'Quiz not found');
      res.json(result.rows[0]);
    } else {
      const sqlite = getSqliteDb();
      const quiz = sqlite.prepare('SELECT * FROM quizzes WHERE id = ?').get(id);
      if (!quiz) throw new AppError(404, 'Quiz not found');
      res.json(quiz);
    }
  } catch (error) {
    next(error);
  }
});

export default router;
