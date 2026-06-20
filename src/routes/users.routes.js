const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/users.controller');

router.post('/users', asyncHandler(ctrl.register));
router.post('/users/login', asyncHandler(ctrl.login));
router.get('/user', requireAuth, asyncHandler(ctrl.getCurrentUser));
router.put('/user', requireAuth, asyncHandler(ctrl.updateUser));

module.exports = router;
