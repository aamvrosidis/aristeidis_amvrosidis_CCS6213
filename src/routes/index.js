const express = require('express');
const router = express.Router();

router.use(require('./users.routes'));
router.use(require('./profiles.routes'));
router.use(require('./articles.routes'));
router.use(require('./tags.routes'));

module.exports = router;
