import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load env variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Import Middlewares
import { errorHandler } from './middleware/errorHandler';

// Import Routes
import authRouter from './routes/auth.routes';
import adminRouter from './routes/admin.routes';
import storesRouter from './routes/stores.routes';
import ratingsRouter from './routes/ratings.routes';
import ownerRouter from './routes/owner.routes';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // Allow all origins for local dev environment
  credentials: true,
}));

// Parse JSON request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets in production if needed
// (optional placeholder)

// Mount API routes
app.use('/auth', authRouter);
app.use('/admin', adminRouter);
app.use('/stores', storesRouter);
app.use('/ratings', ratingsRouter);
app.use('/owner', ownerRouter);

// Basic health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date() });
});

// Centralized Global Error Handler Middleware
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
