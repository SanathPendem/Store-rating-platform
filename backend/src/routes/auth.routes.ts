import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validation';
import { signupSchema, loginSchema, changePasswordSchema } from '../utils/validationSchemas';
import { authenticate } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtsignkey123!@#';

// POST /auth/signup - Self-service signup (normal users only)
router.post('/signup', validate(signupSchema), async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { name, email, address, password } = req.body;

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
       VALUES ($1, $2, $3, $4, 'user')
       RETURNING id, name, email, address, role, created_at`,
      [name, email, passwordHash, address]
    );

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: result.rows[0],
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/login - User Login (all roles)
router.post('/login', validate(loginSchema), async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { email, password } = req.body;

  try {
    // Fetch user
    const result = await query(
      'SELECT id, name, email, password_hash, address, role FROM users WHERE email = $1',
      [email]
    );

    if (!result.rowCount || result.rowCount === 0) {
      return next(new AppError('Invalid email or password', 401));
    }

    const user = result.rows[0];

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return next(new AppError('Invalid email or password', 401));
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          address: user.address,
          role: user.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /auth/password - Password update (Authenticated users)
router.put('/password', authenticate, validate(changePasswordSchema), async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { password } = req.body;
  const userId = req.user?.id;

  try {
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Update in database
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);

    res.status(200).json({
      status: 'success',
      message: 'Password updated successfully',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
