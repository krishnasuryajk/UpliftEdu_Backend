# UpliftEdu Backend - Education Management System

A comprehensive Node.js backend API for managing education courses, student enrollments, class sessions, and attendance tracking.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [API Documentation](#api-documentation)
- [Architecture](#architecture)
- [Security Features](#security-features)
- [Improvements Made](#improvements-made)
- [Database Setup](#database-setup)
- [API Endpoints](#api-endpoints)
- [Troubleshooting](#troubleshooting)

## ✨ Features

- **Multi-role Authentication** - Admin, Sales, Mentor, Student roles with JWT tokens
- **Course Management** - Create and manage courses and batches
- **Student Enrollment** - Public enrollment with sales team workflow
- **Class Sessions** - Schedule and manage class sessions
- **Attendance Tracking** - Student attendance and feedback system
- **Notifications** - Automated email notifications and reminders
- **Reports** - Dashboard statistics and progress reports
- **API Documentation** - Interactive Swagger/OpenAPI documentation

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (Access + Refresh tokens)
- **Email**: Nodemailer
- **Scheduling**: node-cron
- **Validation**: express-validator
- **Logging**: Winston
- **Security**: Helmet, Rate Limiting
- **Documentation**: Swagger/OpenAPI

## 📁 Project Structure

```
UpliftEdu_Backend/
├── src/
│   ├── config/          # Configuration files
│   │   ├── database.js  # Database connection
│   │   ├── email.js     # Email configuration
│   │   ├── env.js       # Environment validation
│   │   ├── jwt.js       # JWT utilities
│   │   ├── logger.js    # Winston logging
│   │   └── swagger.js   # API documentation
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Express middleware
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── rateLimiter.middleware.js
│   │   ├── requestId.middleware.js
│   │   ├── requestLogger.middleware.js
│   │   ├── role.middleware.js
│   │   └── validation.middleware.js
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Utility functions
│   │   ├── errors.js
│   │   ├── helpers.js
│   │   ├── responseFormatter.js
│   │   └── validators.js
│   ├── app.js           # Express app setup
│   └── scheduler.js     # Cron jobs
├── database/
│   └── migrations/      # SQL migration files
├── logs/                # Application logs
├── server.js            # Server entry point
└── package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Installation

1. **Clone the repository and install dependencies**
```bash
npm install
```

2. **Set up environment variables**
```bash
cp env.template .env
# Edit .env with your configuration
```

3. **Create the database**
```sql
CREATE DATABASE upliftedu_db;
```

4. **Run database migrations**
```bash
# Run migration files in database/migrations/
psql -U postgres -d upliftedu_db -f database/migrations/001_create_refresh_tokens_table.sql
psql -U postgres -d upliftedu_db -f database/migrations/002_add_database_indexes.sql
```

5. **Start the development server**
```bash
npm run dev
```

6. **Start the production server**
```bash
npm start
```

The server will start on `http://localhost:5000` (or the port specified in `.env`)

## ⚙️ Configuration

### Environment Variables

Copy `env.template` to `.env` and configure:

```env
# Application
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=upliftedu_db
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_REFRESH_SECRET=your_super_secret_refresh_key
JWT_EXPIRE=7d
JWT_REFRESH_EXPIRE=30d

# Email (SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=noreply@upliftedu.com

# Optional
LOG_LEVEL=info
DB_POOL_MAX=20
```

**Required Variables:**
- `JWT_SECRET` - Must be set (generate a strong random string)
- `JWT_REFRESH_SECRET` - Must be set (different from JWT_SECRET)
- `DB_NAME`, `DB_USER`, `DB_PASSWORD` - Database credentials
- `EMAIL_USER`, `EMAIL_PASSWORD` - Email service credentials

## 📚 API Documentation

### Interactive Documentation

Once the server is running, access the interactive API documentation:

```
http://localhost:5000/api-docs
```

The Swagger UI provides:
- Complete API endpoint documentation
- Try-it-out functionality
- Request/response schemas
- Authentication examples

### Health Check

```bash
GET /health
```

Returns server and database status.

## 🏗️ Architecture

### Request Flow

```
Client Request
    ↓
Express App (app.js)
    ↓
Middleware (auth, validation, rate limiting)
    ↓
Routes (routes/*.js)
    ↓
Controllers (controllers/*.js)
    ↓
Services (services/*.js) - Business Logic
    ↓
Models (models/*.js) - Database Queries
    ↓
PostgreSQL Database
```

### Key Components

#### 1. Authentication Flow
- User logs in → `POST /api/auth/login`
- JWT tokens generated (access + refresh)
- Access token used for API requests
- Refresh token stored in database
- Token validated via `authMiddleware`

#### 2. Role-Based Access Control
- Roles: `admin`, `sales`, `mentor`, `student`
- `roleMiddleware` enforces permissions
- Each role has specific endpoints

#### 3. Student Enrollment Flow
1. Public enrollment: `POST /api/public/enroll`
2. Sales reviews: `GET /api/sales/enrollments`
3. Sales updates status: `PUT /api/sales/enrollments/:id/status`
4. Sales activates student: `POST /api/sales/enrollments/:id/activate`
5. Student receives credentials via email

#### 4. Scheduled Tasks
- Daily class reminders (6 PM)
- Daily mentor reminders (9 AM)
- Weekly progress reports (Sunday 8 AM)
- Attendance warnings (Monday 9 AM)
- Refresh token cleanup (Daily 2 AM)

## 🔒 Security Features

### Implemented Security Measures

1. **Rate Limiting**
   - Auth endpoints: 5 requests per 15 minutes
   - General API: 100 requests per 15 minutes
   - Prevents brute force attacks

2. **Security Headers (Helmet)**
   - XSS protection
   - Clickjacking protection
   - MIME sniffing prevention
   - Content Security Policy

3. **JWT Token Management**
   - Access tokens (short-lived)
   - Refresh tokens (stored in database)
   - Token revocation support
   - Password changes revoke all tokens

4. **Input Validation**
   - All critical endpoints validated
   - Email format validation
   - Password strength requirements
   - SQL injection prevention

5. **Environment Validation**
   - Required variables validated on startup
   - Prevents misconfiguration

6. **Error Handling**
   - Sanitized error messages in production
   - No sensitive data exposure
   - Request ID tracking

## 🎯 Improvements Made

### Phase 1: Security & Infrastructure
- ✅ Environment variable validation
- ✅ Winston structured logging
- ✅ Rate limiting middleware
- ✅ Security headers (Helmet)
- ✅ Database pool optimization
- ✅ SQL injection fixes
- ✅ Refresh token storage model
- ✅ Enhanced health check
- ✅ Scheduler error handling
- ✅ Graceful shutdown

### Phase 2: Authentication & Validation
- ✅ Refresh token integration
- ✅ Token refresh endpoint
- ✅ Input validation middleware
- ✅ Custom error classes
- ✅ Request ID tracking
- ✅ Enhanced error handling

### Phase 3: Documentation & Features
- ✅ Swagger/OpenAPI documentation
- ✅ Enhanced validation coverage
- ✅ Response formatter utility
- ✅ Request/response logging

## 🗄️ Database Setup

### Core Tables

- `users` - Authentication (email, password, role)
- `students` - Student profiles
- `mentors` - Mentor profiles
- `sales_team` - Sales team profiles
- `admins` - Admin profiles
- `courses` - Course information
- `batches` - Batch information
- `enrollments` - Student enrollments
- `class_sessions` - Scheduled classes
- `student_attendance` - Attendance records
- `refresh_tokens` - JWT refresh tokens
- `activity_logs` - User activity tracking

### Migrations

Run migration files in order:
1. `001_create_refresh_tokens_table.sql` - Creates refresh tokens table
2. `002_add_database_indexes.sql` - Adds performance indexes

## 📡 API Endpoints

### Public Routes (`/api/public`)
- `GET /courses` - List active courses
- `GET /courses/:course_id` - Get course details
- `POST /enroll` - Submit enrollment request

### Authentication (`/api/auth`)
- `POST /login` - User login (rate limited)
- `POST /refresh-token` - Refresh access token
- `POST /change-password` - Change password (auth required)
- `POST /logout` - Logout (revoke token)
- `POST /logout-all` - Logout from all devices
- `GET /profile` - Get user profile

### Admin Routes (`/api/admin`) - Admin only
- `POST /sales/create` - Create sales account
- `POST /mentor/create` - Create mentor account
- `GET /sales` - List all sales members
- `GET /mentors` - List all mentors
- `POST /assign-mentor` - Assign mentor to batch
- `POST /courses` - Create course
- `GET /courses` - List all courses
- `POST /batches` - Create batch
- `GET /batches` - List all batches

### Sales Routes (`/api/sales`) - Sales only
- `GET /enrollments` - List enrollments (with filters)
- `GET /enrollments/:id` - Get enrollment details
- `PUT /enrollments/:id/status` - Update enrollment status
- `POST /enrollments/:id/activate` - Activate student account
- `PUT /enrollments/:id/assign` - Assign enrollment to self
- `GET /dashboard-stats` - Get dashboard statistics

### Student Routes (`/api/student`) - Student only
- `GET /courses` - Get enrolled courses
- `GET /batches/:id/calendar` - Get course calendar
- `POST /sessions/:id/attendance` - Submit attendance/feedback

### Mentor Routes (`/api/mentor`) - Mentor only
- `GET /batches` - Get assigned batches
- `POST /batches/:id/sessions` - Create class session
- `GET /sessions/:id/attendance` - View attendance

## 🔧 Usage Examples

### Authentication

**Login:**
```bash
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Refresh Token:**
```bash
POST /api/auth/refresh-token
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Using Access Token:**
```bash
GET /api/auth/profile
Authorization: Bearer <access_token>
```

### Enrollment

**Submit Enrollment:**
```bash
POST /api/public/enroll
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890",
  "course_id": 1,
  "date_of_birth": "2000-01-01",
  "address": "123 Main St"
}
```

## 🧪 Testing

### Test Environment Validation
```bash
# Remove a required env variable
# App should fail to start with clear error
```

### Test Rate Limiting
```bash
# Try logging in 6 times quickly
# 6th attempt should return 429 status
```

### Test Health Check
```bash
curl http://localhost:5000/health
```

### Test API Documentation
```bash
# Visit http://localhost:5000/api-docs
# Use "Try it out" feature
```

## 🐛 Troubleshooting

### Database Connection Issues
- Check `.env` file has correct DB credentials
- Ensure PostgreSQL is running
- Verify database exists
- Check connection timeout settings

### Email Not Sending
- Check SMTP credentials in `.env`
- For Gmail, use App-Specific Password
- Check email service logs in `logs/error.log`

### JWT Token Issues
- Ensure `JWT_SECRET` and `JWT_REFRESH_SECRET` are set in `.env`
- Check token expiration settings
- Verify token in request header: `Authorization: Bearer <token>`
- Check if token is revoked in database

### Rate Limiting Too Strict
- Adjust limits in `src/middleware/rateLimiter.middleware.js`
- Or set via environment variables (future enhancement)

### Logs Not Appearing
- Check `logs/` directory exists
- Verify file permissions
- Check `LOG_LEVEL` in `.env`

### Environment Validation Errors
- Check `.env` file has all required variables
- Verify variable formats (email, URL, etc.)
- See `src/config/env.js` for required variables

## 📝 Development

### Adding a New Endpoint

1. **Add Route** (`src/routes/*.routes.js`)
```javascript
router.get('/new-endpoint', Controller.newMethod);
```

2. **Add Controller Method** (`src/controllers/*Controller.js`)
```javascript
static async newMethod(req, res, next) {
  try {
    // Logic here
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
```

3. **Add Validation** (if needed)
```javascript
const { validateId } = require('../middleware/validation.middleware');
router.get('/endpoint/:id', validateId, Controller.method);
```

4. **Add Swagger Documentation**
```javascript
/**
 * @swagger
 * /api/endpoint/{id}:
 *   get:
 *     summary: Get endpoint
 *     tags: [Tag]
 *     ...
 */
```

### Adding Middleware

```javascript
// In route file
router.use(authMiddleware); // Require authentication
router.use(roleMiddleware('admin')); // Require specific role
```

### Logging

```javascript
const logger = require('../config/logger');

logger.info('Info message', { context: 'data' });
logger.error('Error message', { error: error.message });
```

## 📦 Dependencies

### Production
- `express` - Web framework
- `pg` - PostgreSQL client
- `jsonwebtoken` - JWT authentication
- `bcryptjs` - Password hashing
- `nodemailer` - Email service
- `node-cron` - Scheduled tasks
- `express-validator` - Input validation
- `winston` - Logging
- `helmet` - Security headers
- `express-rate-limit` - Rate limiting
- `compression` - Response compression
- `envalid` - Environment validation
- `swagger-jsdoc` - API documentation
- `swagger-ui-express` - Swagger UI

### Development
- `nodemon` - Auto-restart on file changes

## 📊 Logging

Logs are stored in the `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only

Log levels: `error`, `warn`, `info`, `debug`

## 🔄 Scheduled Tasks

- **Class Reminders**: Daily at 6 PM
- **Mentor Reminders**: Daily at 9 AM
- **Weekly Reports**: Sunday at 8 AM
- **Attendance Warnings**: Monday at 9 AM
- **Token Cleanup**: Daily at 2 AM

## 📚 Additional Resources

- **API Documentation**: `http://localhost:5000/api-docs`
- **Health Check**: `http://localhost:5000/health`
- **Environment Template**: `env.template`

## 🤝 Contributing

1. Follow the existing code structure
2. Add validation to new endpoints
3. Document endpoints in Swagger
4. Add error handling
5. Write tests (when test framework is added)

## 📄 License

ISC

## 👥 Support

For issues or questions:
- Check the troubleshooting section
- Review logs in `logs/` directory
- Check API documentation at `/api-docs`

---

**Last Updated**: 2024

