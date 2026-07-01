import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { adminAddUserSchema, adminAddStoreSchema, paginationQuerySchema } from '../utils/validationSchemas';

const router = Router();

// Apply auth middleware to all admin routes
router.use(authenticate);
router.use(requireRole(['admin']));

// GET /admin/stats - Admin Dashboard stats
router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const usersCount = await query('SELECT COUNT(*)::int as count FROM users');
    const storesCount = await query('SELECT COUNT(*)::int as count FROM stores');
    const ratingsCount = await query('SELECT COUNT(*)::int as count FROM ratings');

    res.status(200).json({
      status: 'success',
      data: {
        totalUsers: usersCount.rows[0].count,
        totalStores: storesCount.rows[0].count,
        totalRatings: ratingsCount.rows[0].count,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /admin/users - Sortable, filterable list of users (normal, admin, and owners)
router.get('/users', validate(paginationQuerySchema, 'query'), async (req: Request, res: Response, next: NextFunction) => {
  const { page, limit, sortBy, sortOrder, search } = req.query as any;
  const offset = (page - 1) * limit;

  // Validate sort field to prevent SQL injection in ORDER BY
  const validSortFields = ['name', 'email', 'address', 'role', 'created_at'];
  const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'name';
  const actualSortOrder = sortOrder === 'desc' ? 'DESC' : 'ASC';

  try {
    const searchQuery = `%${search}%`;

    // Fetch matching users
    const usersResult = await query(
      `SELECT id, name, email, address, role, created_at
       FROM users
       WHERE (name ILIKE $1 OR email ILIKE $1 OR address ILIKE $1)
       ORDER BY ${actualSortBy} ${actualSortOrder}
       LIMIT $2 OFFSET $3`,
      [searchQuery, limit, offset]
    );

    // Fetch total count for pagination metadata
    const countResult = await query(
      `SELECT COUNT(*)::int as total
       FROM users
       WHERE (name ILIKE $1 OR email ILIKE $1 OR address ILIKE $1)`,
      [searchQuery]
    );

    res.status(200).json({
      status: 'success',
      data: {
        users: usersResult.rows,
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

// GET /admin/users/:id - View details of a user
router.get('/users/:id', async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const userId = parseInt(req.params.id);
  if (isNaN(userId)) {
    return next(new AppError('Invalid User ID', 400));
  }

  try {
    const userResult = await query(
      'SELECT id, name, email, address, role, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (!userResult.rowCount || userResult.rowCount === 0) {
      return next(new AppError('User not found', 404));
    }

    const user = userResult.rows[0];

    // If the user is a Store Owner, we retrieve details of their store and its rating
    let storeInfo = null;
    if (user.role === 'owner') {
      const storeResult = await query(
        `SELECT s.id, s.name, s.email, s.address, 
                COALESCE(ROUND(AVG(r.rating), 2), 0.00) AS overall_rating,
                COUNT(r.id)::int AS total_ratings
         FROM stores s
         LEFT JOIN ratings r ON s.id = r.store_id
         WHERE s.owner_id = $1
         GROUP BY s.id`,
        [userId]
      );
      if (storeResult.rowCount && storeResult.rowCount > 0) {
        storeInfo = storeResult.rows[0];
      }
    }

    res.status(200).json({
      status: 'success',
      data: {
        user,
        store: storeInfo,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /admin/users - Admin add new user
router.post('/users', validate(adminAddUserSchema), async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { name, email, address, role, password } = req.body;

  try {
    // Check if email already exists
    const emailCheck = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (emailCheck.rowCount && emailCheck.rowCount > 0) {
      return next(new AppError('Email address is already registered', 400));
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Insert user
    const result = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role, created_at`,
      [name, email, passwordHash, address, role]
    );

    res.status(201).json({
      status: 'success',
      message: 'User created successfully by Administrator',
      data: {
        user: result.rows[0],
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /admin/stores/:id - View details of a store (with its average rating and list of reviews)
router.get('/stores/:id', async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const storeId = parseInt(req.params.id);
  if (isNaN(storeId)) {
    return next(new AppError('Invalid Store ID', 400));
  }

  try {
    // Get store info with dynamic overall rating
    const storeResult = await query(
      `SELECT s.id, s.name, s.email, s.address, s.owner_id,
              COALESCE(ROUND(AVG(r.rating), 2), 0.00) AS overall_rating,
              COUNT(r.id)::int AS total_ratings,
              o.name as owner_name, o.email as owner_email
       FROM stores s
       LEFT JOIN ratings r ON s.id = r.store_id
       LEFT JOIN users o ON s.owner_id = o.id
       WHERE s.id = $1
       GROUP BY s.id, o.id`,
      [storeId]
    );

    if (!storeResult.rowCount || storeResult.rowCount === 0) {
      return next(new AppError('Store not found', 404));
    }

    // Get reviews for this store
    const reviewsResult = await query(
      `SELECT r.id, r.rating, r.created_at, u.name as user_name, u.email as user_email
       FROM ratings r
       JOIN users u ON r.user_id = u.id
       WHERE r.store_id = $1
       ORDER BY r.created_at DESC`,
      [storeId]
    );

    res.status(200).json({
      status: 'success',
      data: {
        store: storeResult.rows[0],
        reviews: reviewsResult.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /admin/stores - Admin add new store
router.post('/stores', validate(adminAddStoreSchema), async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { name, email, address, ownerId } = req.body;

  try {
    // Check if store name or email already exists
    const storeCheck = await query('SELECT id FROM stores WHERE name = $1 OR email = $2', [name, email]);
    if (storeCheck.rowCount && storeCheck.rowCount > 0) {
      return next(new AppError('Store name or email is already registered', 400));
    }

    // If ownerId is provided, verify they are actually a store owner and not already assigned to another store
    if (ownerId) {
      const ownerCheck = await query('SELECT role FROM users WHERE id = $1', [ownerId]);
      if (!ownerCheck.rowCount || ownerCheck.rowCount === 0) {
        return next(new AppError('Selected owner user does not exist', 400));
      }
      if (ownerCheck.rows[0].role !== 'owner') {
        return next(new AppError('Selected user is not a Store Owner', 400));
      }

      const assignedCheck = await query('SELECT id FROM stores WHERE owner_id = $1', [ownerId]);
      if (assignedCheck.rowCount && assignedCheck.rowCount > 0) {
        return next(new AppError('Selected owner is already assigned to another store', 400));
      }
    }

    // Insert store
    const result = await query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id, created_at`,
      [name, email, address, ownerId]
    );

    res.status(201).json({
      status: 'success',
      message: 'Store created successfully by Administrator',
      data: {
        store: result.rows[0],
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
