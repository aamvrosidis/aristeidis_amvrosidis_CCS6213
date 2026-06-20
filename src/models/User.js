const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "can't be blank"],
      unique: true,
      trim: true,
      match: [/^[a-zA-Z0-9_-]+$/, 'is invalid'],
      index: true,
    },
    email: {
      type: String,
      required: [true, "can't be blank"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'is invalid'],
      index: true,
    },
    passwordHash: { type: String, required: true },
    bio: { type: String, default: '' },
    image: { type: String, default: null },
    // Storing the list of followed user ids directly on the follower.
    // For this domain (read-heavy profile/feed lookups, modest fan-out)
    // this is simpler and faster than a separate join collection.
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};

userSchema.methods.validatePassword = async function validatePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.generateJWT = function generateJWT() {
  return jwt.sign({ id: this._id, username: this.username }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// Shape required by the RealWorld spec for the authenticated user payload.
userSchema.methods.toAuthJSON = function toAuthJSON() {
  return {
    username: this.username,
    email: this.email,
    bio: this.bio,
    image: this.image,
    token: this.generateJWT(),
  };
};

// Shape required by the RealWorld spec for public profile payloads.
userSchema.methods.toProfileJSONFor = function toProfileJSONFor(currentUser) {
  const isFollowing = currentUser
    ? currentUser.following.some((id) => id.equals(this._id))
    : false;
  return {
    username: this.username,
    bio: this.bio,
    image: this.image,
    following: isFollowing,
  };
};

module.exports = mongoose.model('User', userSchema);
