import { Router, Request, Response, NextFunction } from 'express';
import { query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { submitRatingSchema } from '../utils/validationSchemas';

const router = Router();

// Apply auth middleware to all rating routes
router.use(authenticate);

// POST /ratings - Submit or modify a rating (Normal users only)
router.post('/', requireRole(['user']), validate(submitRatingSchema), async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { storeId, rating } = req.body;
  const userId = req.user?.id;

  try {
    // Check if store exists
    const storeCheck = await query('SELECT id FROM stores WHERE id = $1', [storeId]);
    if (!storeCheck.rowCount || storeCheck.rowCount === 0) {
      return next(new AppError('Store not found', 404));
    }

    // Upsert rating (if user already rated this store, update the rating)
    const result = await query(
      `INSERT INTO ratings (user_id, store_id, rating, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, store_id)
       DO UPDATE SET rating = EXCLUDED.rating, updated_at = CURRENT_TIMESTAMP
       RETURNING id, user_id, store_id, rating, created_at, updated_at`,
      [userId, storeId, rating]
    );

    res.status(200).json({
      status: 'success',
      message: 'Rating submitted successfully',
      data: {
        rating: result.rows[0],
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
