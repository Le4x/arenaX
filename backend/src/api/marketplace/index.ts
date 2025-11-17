/**
 * Marketplace Routes
 */

import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { AppError } from '../../middleware/error-handler';
import { getPgPool } from '../../db';

const router = Router();

router.get('/items', async (req, res, next) => {
  try {
    const { category, search, sortBy = 'created_at', order = 'DESC' } = req.query;
    const pool = getPgPool();

    let query = 'SELECT * FROM marketplace_items WHERE status = $1';
    const params: any[] = ['published'];

    if (category) {
      query += ' AND category = $' + (params.length + 1);
      params.push(category);
    }

    if (search) {
      query += ' AND (name ILIKE $' + (params.length + 1) + ' OR description ILIKE $' + (params.length + 1) + ')';
      params.push(`%${search}%`);
    }

    query += ` ORDER BY ${sortBy} ${order} LIMIT 50`;

    const result = await pool.query(query, params);
    res.json({ items: result.rows });
  } catch (error) {
    next(error);
  }
});

router.post('/items', authenticate, async (req: any, res, next) => {
  try {
    const { name, description, coverImage, price, category, tags, quizId } = req.body;
    const userId = req.user.id;

    const pool = getPgPool();
    const result = await pool.query(
      `INSERT INTO marketplace_items
       (quiz_id, author_id, name, description, cover_image, price, category, tags, question_count, difficulty)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, 'medium')
       RETURNING *`,
      [quizId, userId, name, description, coverImage, price, category, tags || []]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

router.post('/purchase', authenticate, async (req: any, res, next) => {
  try {
    const { itemId } = req.body;
    const userId = req.user.id;

    const pool = getPgPool();

    // Get item
    const itemResult = await pool.query('SELECT * FROM marketplace_items WHERE id = $1', [itemId]);
    if (itemResult.rows.length === 0) throw new AppError(404, 'Item not found');

    const item = itemResult.rows[0];

    // Create purchase record
    await pool.query(
      `INSERT INTO marketplace_purchases (user_id, item_id, price, currency, status)
       VALUES ($1, $2, $3, 'EUR', 'completed')`,
      [userId, itemId, item.price]
    );

    // Update download count
    await pool.query(
      'UPDATE marketplace_items SET download_count = download_count + 1 WHERE id = $1',
      [itemId]
    );

    res.json({ success: true, downloadUrl: `/api/marketplace/download/${itemId}` });
  } catch (error) {
    next(error);
  }
});

export default router;
