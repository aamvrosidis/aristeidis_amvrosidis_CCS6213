const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { publish, CHANNELS } = require('../services/pubsub.service');

async function getProfile(req, res, next) {
  const user = await User.findOne({ username: req.params.username });
  if (!user) return next(new ApiError(404, { profile: ['not found'] }));
  res.json({ profile: user.toProfileJSONFor(req.user) });
}

async function followUser(req, res, next) {
  const target = await User.findOne({ username: req.params.username });
  if (!target) return next(new ApiError(404, { profile: ['not found'] }));

  if (target._id.equals(req.user._id)) {
    return next(new ApiError(422, { follow: ["can't follow yourself"] }));
  }

  const alreadyFollowing = req.user.following.some((id) => id.equals(target._id));
  if (!alreadyFollowing) {
    req.user.following.push(target._id);
    await req.user.save();

    // Fire-and-forget social signal - the request does not wait on any
    // downstream consumer of this event.
    await publish(CHANNELS.USER_FOLLOWED, {
      followerUsername: req.user.username,
      followeeUsername: target.username,
      followedAt: new Date().toISOString(),
    });
  }

  res.json({ profile: target.toProfileJSONFor(req.user) });
}

async function unfollowUser(req, res, next) {
  const target = await User.findOne({ username: req.params.username });
  if (!target) return next(new ApiError(404, { profile: ['not found'] }));

  req.user.following = req.user.following.filter((id) => !id.equals(target._id));
  await req.user.save();

  res.json({ profile: target.toProfileJSONFor(req.user) });
}

module.exports = { getProfile, followUser, unfollowUser };
