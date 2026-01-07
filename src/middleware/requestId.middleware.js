const { v4: uuidv4 } = require('uuid');

/**
 * Middleware to add a unique request ID to each request
 * Helps with request tracking and debugging
 */
const requestIdMiddleware = (req, res, next) => {
  // Generate or use existing request ID
  req.id = req.headers['x-request-id'] || uuidv4();
  
  // Add request ID to response headers
  res.setHeader('X-Request-ID', req.id);
  
  // Add to logger context (if using structured logging)
  req.loggerContext = {
    requestId: req.id,
    method: req.method,
    path: req.path,
    ip: req.ip
  };
  
  next();
};

module.exports = requestIdMiddleware;

