module.exports = (err, _req, res, _next) => {
  const statusCode = err.status || err.statusCode || 500;
  const payload = {
    error: err.message || 'Internal server error',
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    payload.stack = err.stack;
  }

  if (!res.headersSent) {
    res.status(statusCode).json(payload);
  }
};
