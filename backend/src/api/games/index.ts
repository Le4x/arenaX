/**
 * Games Routes
 */

import { Router } from 'express';
import { z } from 'zod';
import { getPgPool, getSqliteDb } from '../../db';
import { AppError } from '../../middleware/error-handler';
import { authenticate } from '../../middleware/auth';
import { generatePin } from '@arena/shared';
import { logger } from '../../utils/logger';

const router = Router();

const createGameSchema = z.object({
  name: z.string().min(1).max(100),
  mode: z.enum(['offline', 'online']),
  maxTeams: z.number().min(2).max(60),
  quizId: z.string().optional(),
  settings: z.object({
    allowLateJoin: z.boolean().default(true),
    showLeaderboardBetweenQuestions: z.boolean().default(true),
    questionTimeLimit: z.number().min(5).max(300).default(30),
    buzzerTimeLimit: z.number().min(5).max(60).default(15),
    pointsPerCorrectAnswer: z.number().min(0).default(100),
    penaltyForWrongAnswer: z.number().default(0),
    enableAudio: z.boolean().default(true),
    enableImages: z.boolean().default(true),
    theme: z.enum(['default', 'evoludream']).default('evoludream'),
    autoAdvance: z.boolean().default(false),
  }),
});

/**
 * POST /api/games
 * Créer une nouvelle session de jeu
 */
router.post('/', authenticate, async (req: any, res, next) => {
  try {
    const data = createGameSchema.parse(req.body);
    const userId = req.user.id;

    // Generate unique PIN
    const pin = generatePin();

    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    let gameId: string;

    if (pool) {
      const result = await pool.query(
        `INSERT INTO game_sessions (pin, name, mode, state, max_teams, host_id, quiz_id, settings)
         VALUES ($1, $2, $3, 'lobby', $4, $5, $6, $7)
         RETURNING id`,
        [pin, data.name, data.mode, data.maxTeams, userId, data.quizId || null, JSON.stringify(data.settings)]
      );
      gameId = result.rows[0].id;
    } else {
      const sqlite = getSqliteDb();
      const stmt = sqlite.prepare(`
        INSERT INTO game_sessions (id, pin, name, mode, state, max_teams, host_id, quiz_id, settings)
        VALUES (lower(hex(randomblob(16))), ?, ?, ?, 'lobby', ?, ?, ?, ?)
      `);
      stmt.run(pin, data.name, data.mode, data.maxTeams, userId, data.quizId || null, JSON.stringify(data.settings));
      gameId = (sqlite.prepare('SELECT last_insert_rowid() as id').get() as any).id;
    }

    logger.info(`Game created: ${gameId} (PIN: ${pin}) by user ${userId}`);

    res.status(201).json({
      id: gameId,
      pin,
      name: data.name,
      mode: data.mode,
      state: 'lobby',
      maxTeams: data.maxTeams,
      settings: data.settings,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(new AppError(400, 'Validation error'));
    }
    next(error);
  }
});

/**
 * GET /api/games/:id
 * Récupérer une session de jeu
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    let game: any;

    if (pool) {
      const result = await pool.query(
        'SELECT * FROM game_sessions WHERE id = $1',
        [id]
      );
      game = result.rows[0];
    } else {
      const sqlite = getSqliteDb();
      game = sqlite.prepare('SELECT * FROM game_sessions WHERE id = ?').get(id);
    }

    if (!game) {
      throw new AppError(404, 'Game not found');
    }

    res.json({
      id: game.id,
      pin: game.pin,
      name: game.name,
      mode: game.mode,
      state: game.state,
      maxTeams: game.max_teams,
      currentQuestionIndex: game.current_question_index,
      settings: JSON.parse(game.settings),
      createdAt: game.created_at,
      startedAt: game.started_at,
      finishedAt: game.finished_at,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/games/pin/:pin
 * Récupérer une session de jeu par PIN
 */
router.get('/pin/:pin', async (req, res, next) => {
  try {
    const { pin } = req.params;

    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    let game: any;

    if (pool) {
      const result = await pool.query(
        'SELECT * FROM game_sessions WHERE pin = $1',
        [pin]
      );
      game = result.rows[0];
    } else {
      const sqlite = getSqliteDb();
      game = sqlite.prepare('SELECT * FROM game_sessions WHERE pin = ?').get(pin);
    }

    if (!game) {
      throw new AppError(404, 'Game not found');
    }

    res.json({
      id: game.id,
      pin: game.pin,
      name: game.name,
      mode: game.mode,
      state: game.state,
      maxTeams: game.max_teams,
      settings: JSON.parse(game.settings),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/games/:id/teams
 * Récupérer les équipes d'une partie
 */
router.get('/:id/teams', async (req, res, next) => {
  try {
    const { id } = req.params;

    const pool = process.env.DATABASE_URL ? getPgPool() : null;
    let teams: any[];

    if (pool) {
      const result = await pool.query(
        'SELECT * FROM teams WHERE game_session_id = $1 ORDER BY score DESC',
        [id]
      );
      teams = result.rows;
    } else {
      const sqlite = getSqliteDb();
      teams = sqlite.prepare(
        'SELECT * FROM teams WHERE game_session_id = ? ORDER BY score DESC'
      ).all(id) as any[];
    }

    res.json({
      teams: teams.map(t => ({
        id: t.id,
        name: t.name,
        color: t.color,
        avatar: t.avatar,
        score: t.score,
        rank: t.rank,
        isConnected: !!t.is_connected,
        joinedAt: t.joined_at,
      })),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/games/:id
 * Supprimer une session de jeu
 */
router.delete('/:id', authenticate, async (req: any, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const pool = process.env.DATABASE_URL ? getPgPool() : null;

    if (pool) {
      const result = await pool.query(
        'DELETE FROM game_sessions WHERE id = $1 AND host_id = $2 RETURNING id',
        [id, userId]
      );
      if (result.rowCount === 0) {
        throw new AppError(404, 'Game not found or not authorized');
      }
    } else {
      const sqlite = getSqliteDb();
      const info = sqlite.prepare(
        'DELETE FROM game_sessions WHERE id = ? AND host_id = ?'
      ).run(id, userId);
      if (info.changes === 0) {
        throw new AppError(404, 'Game not found or not authorized');
      }
    }

    logger.info(`Game deleted: ${id} by user ${userId}`);

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
