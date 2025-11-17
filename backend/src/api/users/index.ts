/**
 * Users Routes
 */

import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { getPgPool } from '../../db';

const router = Router();

router.get('/profile', authenticate, async (req: any, res, next) => {
  try {
    const userId = req.user.id;
    const pool = getPgPool();

    const result = await pool.query(
      'SELECT id, email, username, display_name, avatar, role, is_premium, created_at FROM users WHERE id = $1',
      [userId]
    );

    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch('/profile', authenticate, async (req: any, res, next) => {
  try {
    const userId = req.user.id;
    const { displayName, avatar } = req.body;
    const pool = getPgPool();

    await pool.query(
      'UPDATE users SET display_name = $1, avatar = $2 WHERE id = $3',
      [displayName, avatar, userId]
    );

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
