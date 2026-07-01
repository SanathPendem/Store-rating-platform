# ⭐ Store Rating Platform

A full-stack web application designed for users to discover, rate, and manage stores. The platform implements secure role-based access control with distinct dashboards for **System Administrators**, **Store Owners**, and **Normal Users**.

## ✨ Features

- **Role-Based Authentication**: Secure JWT-based auth separating Admin, Owner, and User flows.
- **Dynamic Rating Aggregation**: Store ratings are dynamically computed on the backend using efficient SQL aggregations (no redundant data).
- **Zod Validation**: Robust input validation for all API requests ensuring strong data integrity.
- **Premium UI**: Built with a sleek, dark-mode Glassmorphism design system in React.
- **Scalable Architecture**: Global error handlers, cursor/offset pagination, and modular routing.

---

## 📸 Screenshots

*(Add your screenshots here before pushing!)*

### Admin Dashboard
![Admin Dashboard](./screenshots/admin-dashboard.png)
*Admins can manage user accounts, assign owners to stores, and monitor total platform metrics.*

### User Dashboard
![User Dashboard](./screenshots/user-dashboard.png)
*Users can search stores, view average ratings, and submit feedback.*

### Store Owner Dashboard
![Owner Dashboard](./screenshots/owner-dashboard.png)
*Store owners get a dedicated portal to review consumer feedback left specifically for their business.*

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v18+)
- PostgreSQL (v14+)

### 1. Database Setup
1. Start your local PostgreSQL server.
2. The default connection expects user `postgres` and password `postgrespassword` on port `5432`. (You can change this by creating a `.env` file in the backend folder).
3. The backend startup script will automatically create the database `store_rating_db` and seed it with dummy data.

### 2. Backend Setup
```bash
cd backend
npm install
npm run dev
```
*(The backend runs on `http://localhost:5000`)*

### 3. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
*(The frontend runs on `http://localhost:5173` or `http://localhost:3000`)*

---

## 🔑 Default Seeded Accounts

Use these credentials to test the role-based dashboards:

- **Admin Account**: `admin@storerating.com`
- **User Account**: `user@storerating.com` 
- **Store Owner**: `owner1@storerating.com`
- **Password (All Accounts)**: `Password123!`

---

## 📡 Core API Endpoints

### Authentication
- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Authenticate and receive JWT
- `PUT /api/auth/password` - Update account password

### Admin Routes
- `GET /api/admin/stats` - Get platform statistics
- `GET /api/admin/users` - Paginated list of users
- `POST /api/admin/users` - Create a new user account
- `GET /api/admin/stores` - Paginated list of stores
- `POST /api/admin/stores` - Create a new store & assign an owner

### User / Store Routes
- `GET /api/stores` - Paginated stores with aggregated average ratings
- `POST /api/ratings` - Submit or modify a store rating

### Owner Routes
- `GET /api/owner/dashboard` - Get assigned store details and associated reviews

---

## 🛠️ Technology Stack
- **Frontend**: React, Vite, TypeScript, Lucide Icons, Vanilla CSS
- **Backend**: Node.js, Express, TypeScript, pg-pool (PostgreSQL), Zod, bcryptjs, jsonwebtoken
