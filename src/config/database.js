const { Pool } = require('pg');
const env = require('./env');
const logger = require('./logger');

const pool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  statement_timeout: 5000, // 5 seconds query timeout
});

pool.on('connect', () => {
  logger.info('✅ Connected to PostgreSQL database', {
    host: env.DB_HOST,
    database: env.DB_NAME
  });
});

pool.on('error', (err) => {
  logger.error('❌ Unexpected error on idle database client', {
    error: err.message,
    stack: err.stack
  });
  // Don't exit in production, let the app handle reconnection
  if (env.NODE_ENV === 'development') {
    process.exit(-1);
  }
});

// Test database connection
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    logger.error('❌ Database connection test failed', { error: err.message });
  } else {
    logger.info('✅ Database connection test successful');
  }
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};