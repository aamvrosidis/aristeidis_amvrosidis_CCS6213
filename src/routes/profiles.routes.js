const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, attachUserIfPresent } = require('../middleware/auth');
const ctrl = require('../controllers/profiles.controller');

router.get('/profiles/:username', attachUserIfPresent, asyncHandler(ctrl.getProfile));
router.post('/profiles/:username/follow', requireAuth, asyncHandler(ctrl.followUser));
router.delete('/profiles/:username/follow', requireAuth, asyncHandler(ctrl.unfollowUser));

module.exports = router;
