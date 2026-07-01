import { Router, Request, Response, NextFunction } from 'express';
import { query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { paginationQuerySchema } from '../utils/validationSchemas';

const router = Router();

// Apply auth middleware to all store routes
router.use(authenticate);

// GET /stores - Sortable, filterable, and paginated list of all stores
// Displays Store Name, Address, Overall Rating, and User's Submitted Rating
router.get('/', validate(paginationQuerySchema, 'query'), async (req: Request, res: Response, next: NextFunction) => {
  const { page, limit, sortBy, sortOrder, search } = req.query as any;
  const offset = (page - 1) * limit;
  const userId = req.user?.id;

  // Validate sort field
  const validSortFields = ['name', 'email', 'address', 'overall_rating', 'created_at'];
  let actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'name';
  const actualSortOrder = sortOrder === 'desc' ? 'DESC' : 'ASC';

  // Map sort fields for SQL query
  if (actualSortBy === 'overall_rating') {
    actualSortBy = 'COALESCE(AVG(r.rating), 0)';
  } else {
    // Prefix with table alias to avoid ambiguity
    actualSortBy = `s.${actualSortBy}`;
  }

  try {
    const searchQuery = `%${search}%`;

    // Fetch stores list, computing average rating and extracting the current user's rating (if any)
    const storesResult = await query(
      `SELECT s.id, s.name, s.email, s.address, s.owner_id, s.created_at,
              COALESCE(ROUND(AVG(r.rating), 2), 0.00) AS overall_rating,
              COUNT(r.id)::int AS total_ratings,
              MAX(CASE WHEN ur.user_id = $1 THEN ur.rating ELSE NULL END) AS user_submitted_rating
       FROM stores s
       LEFT JOIN ratings r ON s.id = r.store_id
       LEFT JOIN ratings ur ON s.id = ur.store_id AND ur.user_id = $1
       WHERE (s.name ILIKE $2 OR s.address ILIKE $2)
       GROUP BY s.id
       ORDER BY ${actualSortBy} ${actualSortOrder}
       LIMIT $3 OFFSET $4`,
      [userId, searchQuery, limit, offset]
    );

    // Fetch total count for pagination metadata
    const countResult = await query(
      `SELECT COUNT(*)::int as total
       FROM stores s
       WHERE (s.name ILIKE $1 OR s.address ILIKE $1)`,
      [searchQuery]
    );

    res.status(200).json({
      status: 'success',
      data: {
        stores: storesResult.rows.map(row => ({
          ...row,
          overall_rating: parseFloat(row.overall_rating),
          user_submitted_rating: row.user_submitted_rating ? parseInt(row.user_submitted_rating) : null,
        })),
        pagination: {
          total: countResult.rows[0].total,
          page,
          limit,
          totalPages: Math.ceil(countResult.rows[0].total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
