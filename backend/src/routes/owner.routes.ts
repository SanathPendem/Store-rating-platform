import { Router, Request, Response, NextFunction } from 'express';
import { query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// Apply auth middleware to all owner routes
router.use(authenticate);
router.use(requireRole(['owner']));

// GET /owner/dashboard - Get owner's store details, average rating, and list of reviews
router.get('/dashboard', async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const ownerId = req.user?.id;
  const { sortBy, sortOrder } = req.query as any;

  // Validate sort field
  const validSortFields = ['user_name', 'user_email', 'rating', 'created_at'];
  const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
  const actualSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

  // Map sort fields for SQL query
  let sortSql = 'r.created_at';
  if (actualSortBy === 'user_name') {
    sortSql = 'u.name';
  } else if (actualSortBy === 'user_email') {
    sortSql = 'u.email';
  } else if (actualSortBy === 'rating') {
    sortSql = 'r.rating';
  }

  try {
    // 1. Fetch store owned by this user, along with average rating
    const storeResult = await query(
      `SELECT s.id, s.name, s.email, s.address,
              COALESCE(ROUND(AVG(r.rating), 2), 0.00) AS overall_rating,
              COUNT(r.id)::int AS total_ratings
       FROM stores s
       LEFT JOIN ratings r ON s.id = r.store_id
       WHERE s.owner_id = $1
       GROUP BY s.id`,
      [ownerId]
    );

    if (!storeResult.rowCount || storeResult.rowCount === 0) {
      return res.status(200).json({
        status: 'success',
        message: 'No store is currently assigned to this Store Owner.',
        data: {
          store: null,
          reviews: [],
        },
      });
    }

    const store = storeResult.rows[0];

    // 2. Fetch list of users who submitted reviews, with sorting
    const reviewsResult = await query(
      `SELECT r.id, r.rating, r.created_at, u.name as user_name, u.email as user_email
       FROM ratings r
       JOIN users u ON r.user_id = u.id
       WHERE r.store_id = $1
       ORDER BY ${sortSql} ${actualSortOrder}`,
      [store.id]
    );

    res.status(200).json({
      status: 'success',
      data: {
        store: {
          ...store,
          overall_rating: parseFloat(store.overall_rating),
        },
        reviews: reviewsResult.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
