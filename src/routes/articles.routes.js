const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, attachUserIfPresent } = require('../middleware/auth');
const ctrl = require('../controllers/articles.controller');
const commentsCtrl = require('../controllers/comments.controller');

// IMPORTANT: /articles/feed must be registered before /articles/:slug,
// otherwise Express would treat "feed" as a slug value.
router.get('/articles/feed', requireAuth, asyncHandler(ctrl.feedArticles));

router.get('/articles', attachUserIfPresent, asyncHandler(ctrl.listArticles));
router.post('/articles', requireAuth, asyncHandler(ctrl.createArticle));

router.get('/articles/:slug', attachUserIfPresent, asyncHandler(ctrl.getArticle));
router.put('/articles/:slug', requireAuth, asyncHandler(ctrl.updateArticle));
router.delete('/articles/:slug', requireAuth, asyncHandler(ctrl.deleteArticle));

router.post('/articles/:slug/favorite', requireAuth, asyncHandler(ctrl.favoriteArticle));
router.delete('/articles/:slug/favorite', requireAuth, asyncHandler(ctrl.unfavoriteArticle));

router.get('/articles/:slug/comments', attachUserIfPresent, asyncHandler(commentsCtrl.listComments));
router.post('/articles/:slug/comments', requireAuth, asyncHandler(commentsCtrl.addComment));
router.delete('/articles/:slug/comments/:id', requireAuth, asyncHandler(commentsCtrl.deleteComment));

module.exports = router;
