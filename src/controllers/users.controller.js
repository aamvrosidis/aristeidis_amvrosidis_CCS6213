const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function register(req, res, next) {
  const { username, email, password } = req.body.user || {};

  const errors = {};
  if (!username) errors.username = ["can't be blank"];
  if (!email) errors.email = ["can't be blank"];
  if (!password) errors.password = ["can't be blank"];
  if (Object.keys(errors).length) return next(new ApiError(422, errors));

  const user = new User({ username, email });
  await user.setPassword(password);
  await user.save();

  res.status(201).json({ user: user.toAuthJSON() });
}

async function login(req, res, next) {
  const { email, password } = req.body.user || {};

  if (!email || !password) {
    return next(new ApiError(422, { 'email or password': ["can't be blank"] }));
  }

  const user = await User.findOne({ email });
  const valid = user ? await user.validatePassword(password) : false;

  if (!valid) {
    // Deliberately identical error whether the email is unknown or the
    // password is wrong, so the endpoint can't be used to enumerate users.
    return next(new ApiError(401, { 'email or password': ['is invalid'] }));
  }

  res.json({ user: user.toAuthJSON() });
}

async function getCurrentUser(req, res) {
  res.json({ user: req.user.toAuthJSON() });
}

async function updateUser(req, res) {
  const fields = req.body.user || {};
  const allowed = ['username', 'email', 'bio', 'image'];

  allowed.forEach((field) => {
    if (fields[field] !== undefined) req.user[field] = fields[field];
  });

  if (fields.password) {
    await req.user.setPassword(fields.password);
  }

  await req.user.save();
  res.json({ user: req.user.toAuthJSON() });
}

module.exports = { register, login, getCurrentUser, updateUser };
