import { Client, Pool } from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgrespassword',
};

async function setup() {
  console.log('Starting Database setup...');

  // 1. Connect to default postgres DB to ensure target database exists
  const defaultClient = new Client({
    ...dbConfig,
    database: 'postgres',
  });

  try {
    await defaultClient.connect();
    const dbName = process.env.DB_NAME || 'store_rating_db';
    
    const dbCheck = await defaultClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );

    if (dbCheck.rowCount === 0) {
      console.log(`Database "${dbName}" does not exist. Creating it...`);
      // CREATE DATABASE cannot run inside a transaction, must run on separate client
      await defaultClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database "${dbName}" created successfully.`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } catch (err) {
    console.error('Error checking/creating database:', err);
    process.exit(1);
  } finally {
    await defaultClient.end();
  }

  // 2. Connect to the target store_rating_db database
  const pool = new Pool({
    ...dbConfig,
    database: process.env.DB_NAME || 'store_rating_db',
  });

  try {
    console.log('Connecting to target database to create tables...');

    // Drop tables if they exist to start fresh
    console.log('Dropping old tables if they exist...');
    await pool.query('DROP TABLE IF EXISTS ratings CASCADE');
    await pool.query('DROP TABLE IF EXISTS stores CASCADE');
    await pool.query('DROP TABLE IF EXISTS users CASCADE');
    await pool.query('DROP TYPE IF EXISTS user_role CASCADE');

    // Create user_role ENUM type
    console.log('Creating ENUM types...');
    await pool.query(`
      CREATE TYPE user_role AS ENUM ('admin', 'user', 'owner');
    `);

    // Create users table
    console.log('Creating users table...');
    await pool.query(`
      CREATE TABLE users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(60) NOT NULL CHECK (char_length(name) >= 20 AND char_length(name) <= 60),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        address VARCHAR(400) NOT NULL CHECK (char_length(address) <= 400),
        role user_role NOT NULL DEFAULT 'user',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create stores table
    console.log('Creating stores table...');
    await pool.query(`
      CREATE TABLE stores (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        address VARCHAR(400) NOT NULL CHECK (char_length(address) <= 400),
        owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create ratings table
    console.log('Creating ratings table...');
    await pool.query(`
      CREATE TABLE ratings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_user_store_rating UNIQUE (user_id, store_id)
      );
    `);

    console.log('Tables created successfully. Seeding initial data...');

    // Hash a generic password for testing: 'Password123!'
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123!', salt);

    // 1. Seed Users (Admin, User, Store Owners)
    // Remember, name must be 20 to 60 characters!
    const adminUser = await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'System Administrator User', 
        'admin@storerating.com', 
        passwordHash, 
        '123 Admin Headquarters Plaza, Central City, Admin Land', 
        'admin'
      ]
    );

    const normalUser1 = await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'Normal Customer Account One', 
        'user@storerating.com', 
        passwordHash, 
        '456 Consumer Boulevard, Shopsville, Customer District', 
        'user'
      ]
    );

    const normalUser2 = await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'Normal Customer Account Two', 
        'user2@storerating.com', 
        passwordHash, 
        '789 Shopper Lane, Retail City, Buyer County', 
        'user'
      ]
    );

    const ownerUser1 = await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'Store Owner Manager One', 
        'owner1@storerating.com', 
        passwordHash, 
        '789 Retail Avenue, Business Park, Owner Zone', 
        'owner'
      ]
    );

    const ownerUser2 = await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        'Store Owner Manager Two', 
        'owner2@storerating.com', 
        passwordHash, 
        '101 Commercial Street, Downtown Shop Row', 
        'owner'
      ]
    );

    console.log('Seeded users successfully.');

    // 2. Seed Stores
    const store1 = await pool.query(
      `INSERT INTO stores (name, email, address, owner_id) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        'Gourmet Coffee & Pastry', 
        'coffee@gourmet.com', 
        '88 Espresso Way, Cafe District, Cityville', 
        ownerUser1.rows[0].id
      ]
    );

    const store2 = await pool.query(
      `INSERT INTO stores (name, email, address, owner_id) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        'Tech Gadgets Emporium', 
        'info@techgadgets.com', 
        '250 Silicon Boulevard, Innovation Zone, Cityville', 
        ownerUser2.rows[0].id
      ]
    );

    const store3 = await pool.query(
      `INSERT INTO stores (name, email, address, owner_id) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        'Fresh Organic Groceries', 
        'contact@freshorganic.com', 
        '42 Green Field Drive, Market Square, Cityville', 
        null
      ]
    );

    console.log('Seeded stores successfully.');

    // 3. Seed Ratings
    await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3)`,
      [normalUser1.rows[0].id, store1.rows[0].id, 5]
    );

    await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3)`,
      [normalUser1.rows[0].id, store2.rows[0].id, 3]
    );

    await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3)`,
      [normalUser2.rows[0].id, store1.rows[0].id, 4]
    );

    console.log('Seeded ratings successfully.');
    console.log('Database initialization completed successfully!');

  } catch (err) {
    console.error('Error setup and seeding database tables:', err);
  } finally {
    await pool.end();
  }
}

setup();
