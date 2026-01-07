const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
require('dotenv').config();

// Validate environment variables on startup
require('./config/env');
const logger = require('./config/logger');

const authRoutes = require('./routes/auth.routes');
const salesRoutes = require('./routes/sales.routes');
const adminRoutes = require('./routes/admin.routes');
const studentRoutes = require('./routes/student.routes');
const mentorRoutes = require('./routes/mentor.routes');
const publicRoutes = require('./routes/public.routes');
const profileRoutes = require('./routes/profile.routes');
const reportsRoutes = require('./routes/reports.routes');
const errorMiddleware = require('./middleware/error.middleware');
const passwordResetRoutes = require('./routes/passwordReset.routes');
const notificationRoutes = require('./routes/notification.routes');
const searchRoutes = require('./routes/search.routes');
const coursesRoutes = require('./routes/courses.routes');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedding if needed
}));

// Compression middleware
app.use(compression());

// CORS configuration
const env = require('./config/env');
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
  optionsSuccessStatus: 200
}));

// Request ID middleware (must be early)
const requestIdMiddleware = require('./middleware/requestId.middleware');
app.use(requestIdMiddleware);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request/Response logging middleware (optional - can be disabled in production)
const requestLogger = require('./middleware/requestLogger.middleware');
if (env.NODE_ENV !== 'production' || process.env.ENABLE_REQUEST_LOGGING === 'true') {
  app.use(requestLogger);
} else {
  // Simple logging for production
  app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`, {
      requestId: req.id,
      ip: req.ip
    });
    next();
  });
}

// Serve static files (uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'UpliftEdu API Documentation'
}));

// Health check with database connectivity
app.get('/health', async (req, res) => {
  const db = require('./config/database');
  try {
    // Test database connection
    await db.query('SELECT NOW()');
    res.json({ 
      status: 'OK', 
      message: 'Server is running',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Health check failed - database connection error', { error: error.message });
    res.status(503).json({ 
      status: 'ERROR', 
      message: 'Server is running but database is unavailable',
      database: 'disconnected',
      timestamp: new Date().toISOString()
    });
  }
});

// Apply general rate limiting to all API routes
const { apiLimiter } = require('./middleware/rateLimiter.middleware');
app.use('/api', apiLimiter);

// Routes
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/courses', coursesRoutes); // Common API - All authenticated users
app.use('/api/sales', salesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/password-reset', passwordResetRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/search', searchRoutes);

// Error handling middleware (must be last)
app.use(errorMiddleware);

module.exports = app;
