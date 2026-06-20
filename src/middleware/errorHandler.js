const ApiError = require('../utils/ApiError');

function notFoundHandler(req, res, next) {
  next(new ApiError(404, { resource: ['not found'] }));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ errors: err.errors });
  }

  // Mongoose schema validation errors -> 422 with per-field messages.
  if (err.name === 'ValidationError') {
    const errors = {};
    Object.keys(err.errors).forEach((key) => {
      errors[key] = [err.errors[key].message];
    });
    return res.status(422).json({ errors });
  }

  // Mongo unique index violation (e.g. duplicate email/username).
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || { field: 1 })[0];
    return res.status(422).json({ errors: { [field]: ['already taken'] } });
  }

  // Malformed ObjectId in a route param.
  if (err.name === 'CastError') {
    return res.status(404).json({ errors: { resource: ['not found'] } });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ errors: { authentication: ['invalid or expired token'] } });
  }

  console.error('[unhandled error]', err);
  return res.status(500).json({ errors: { server: ['internal server error'] } });
}

module.exports = { notFoundHandler, errorHandler };
