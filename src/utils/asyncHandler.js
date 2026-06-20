/**
 * Wraps an async Express handler so that any rejected promise is forwarded
 * to next(err) instead of crashing the process or hanging the request.
 * Keeps controllers free of repetitive try/catch blocks.
 */
module.exports = function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
