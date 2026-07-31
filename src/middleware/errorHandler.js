/**
 * Centralized error-handling middleware for Express.
 * Catches errors thrown or passed via next(err) in route handlers.
 */
function errorHandler(err, _req, res, _next) {
  console.error('Unhandled error:', err.message);

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: {
      message: err.message || 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
}

module.exports = errorHandler;
