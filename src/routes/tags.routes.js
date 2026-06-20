const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/tags.controller');

router.get('/tags', asyncHandler(ctrl.listTags));

module.exports = router;
