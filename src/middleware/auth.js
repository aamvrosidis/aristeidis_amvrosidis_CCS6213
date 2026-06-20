const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * RealWorld clients send `Authorization: Token <jwt>`. We also accept the
 * conventional `Bearer` scheme so the API is friendly to generic HTTP
 * clients and tools like Postman/Insomnia.
 */
function getTokenFromHeader(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if ((scheme === 'Token' || scheme === 'Bearer') && token) return token;
  return null;
}

/**
 * For endpoints that behave differently for guests vs logged-in users
 * (e.g. article list shows `favorited` relative to the caller) but do not
 * require authentication. Never throws - an invalid/missing token simply
 * results in req.user === null.
 */
async function attachUserIfPresent(req, res, next) {
  try {
    const token = getTokenFromHeader(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(payload.id);
    next();
  } catch (err) {
    req.user = null;
    next();
  }
}

/** For endpoints that must reject unauthenticated requests with 401. */
async function requireAuth(req, res, next) {
  try {
    const token = getTokenFromHeader(req);
    if (!token) {
      throw new ApiError(401, { authentication: ['token required'] });
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) {
      throw new ApiError(401, { authentication: ['user not found'] });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) return next(err);
    next(new ApiError(401, { authentication: ['invalid or expired token'] }));
  }
}

module.exports = { requireAuth, attachUserIfPresent };
