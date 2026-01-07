const logger = require('../config/logger');
const env = require('../config/env');

const errorMiddleware = (err, req, res, next) => {
  // Log error with request context
  logger.error('Request error', {
    requestId: req.id,
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userId: req.user?.userId,
    statusCode: err.statusCode || 500,
    name: err.name
  });

  // Use statusCode from error if it's an AppError, otherwise default to 500
  const statusCode = err.statusCode || 500;
  
  // Don't expose internal error details in production
  let message = err.message || 'Internal Server Error';
  if (env.NODE_ENV === 'production' && statusCode === 500 && !err.isOperational) {
    message = 'An internal server error occurred';
  }

  const response = {
    success: false,
    message,
    ...(req.id && { requestId: req.id })
  };

  // Add error details in development
  if (env.NODE_ENV === 'development') {
    response.error = {
      name: err.name,
      message: err.message,
      stack: err.stack
    };
    
    // Add validation errors if present
    if (err.errors) {
      response.errors = err.errors;
    }
  }

  res.status(statusCode).json(response);
};

module.exports = errorMiddleware;