/**
 * Carries an HTTP status and an `errors` object matching the shape the
 * RealWorld spec expects: { errors: { fieldName: ["message", ...] } }
 */
class ApiError extends Error {
  constructor(status, errors) {
    super(JSON.stringify(errors));
    this.status = status;
    this.errors = errors;
  }
}

module.exports = ApiError;
