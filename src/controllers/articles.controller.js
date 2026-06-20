const Article = require('../models/Article');
const User = require('../models/User');
const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const cache = require('../services/cache.service');
const { publish, CHANNELS } = require('../services/pubsub.service');
const { generateSlug } = require('../utils/slugify');

/**
 * Cache keys are namespaced by every input that changes the response body,
 * including the requesting user. This matters because the same article
 * list renders a different `favorited`/`following` flag per viewer, so a
 * single shared key per query would leak one user's personalised state to
 * another (see Technical Report, "Self-Reflection").
 */
function buildListCacheKey(prefix, query, userId) {
  const { tag = '', author = '', favorited = '', limit = 20, offset = 0 } = query;
  return `${prefix}:tag=${tag}:author=${author}:favorited=${favorited}:limit=${limit}:offset=${offset}:user=${
    userId || 'anon'
  }`;
}

async function listArticles(req, res) {
  const { tag, author, favorited, limit = 20, offset = 0 } = req.query;
  const cacheKey = buildListCacheKey('articles:list', req.query, req.user?._id);

  const cached = await cache.get(cacheKey);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json(cached);
  }

  const filter = {};
  if (tag) filter.tagList = tag;

  if (author) {
    const authorDoc = await User.findOne({ username: author });
    filter.author = authorDoc ? authorDoc._id : null; // null -> guaranteed empty result set
  }

  if (favorited) {
    const favoriter = await User.findOne({ username: favorited });
    filter.favoritedBy = favoriter ? favoriter._id : null;
  }

  const [articles, articlesCount] = await Promise.all([
    Article.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(Number(offset))
      .populate('author'),
    Article.countDocuments(filter),
  ]);

  const payload = {
    articles: articles.map((a) => a.toArticleJSONFor(req.user)),
    articlesCount,
  };

  await cache.set(cacheKey, payload, 60);
  res.set('X-Cache', 'MISS');
  res.json(payload);
}

async function feedArticles(req, res) {
  const { limit = 20, offset = 0 } = req.query;
  const cacheKey = buildListCacheKey('articles:feed', req.query, req.user._id);

  const cached = await cache.get(cacheKey);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json(cached);
  }

  const filter = { author: { $in: req.user.following } };

  const [articles, articlesCount] = await Promise.all([
    Article.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(Number(offset))
      .populate('author'),
    Article.countDocuments(filter),
  ]);

  const payload = {
    articles: articles.map((a) => a.toArticleJSONFor(req.user)),
    articlesCount,
  };

  // Shorter TTL than the public list: a personal feed changes whenever the
  // user follows someone new, which the cache key does not encode.
  await cache.set(cacheKey, payload, 30);
  res.set('X-Cache', 'MISS');
  res.json(payload);
}

async function getArticle(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug }).populate('author');
  if (!article) return next(new ApiError(404, { article: ['not found'] }));
  res.json({ article: article.toArticleJSONFor(req.user) });
}

async function createArticle(req, res, next) {
  const { title, description, body, tagList } = req.body.article || {};

  const errors = {};
  if (!title) errors.title = ["can't be blank"];
  if (!description) errors.description = ["can't be blank"];
  if (!body) errors.body = ["can't be blank"];
  if (Object.keys(errors).length) return next(new ApiError(422, errors));

  const article = new Article({
    title,
    description,
    body,
    tagList: Array.isArray(tagList) ? tagList : [],
    author: req.user._id,
    slug: generateSlug(title),
  });

  await article.save();
  await article.populate('author');

  // Article lists/feeds are now stale - invalidate every cached variant.
  await cache.invalidatePattern('articles:list:*');
  await cache.invalidatePattern('articles:feed:*');

  await publish(CHANNELS.ARTICLE_CREATED, {
    slug: article.slug,
    title: article.title,
    authorUsername: req.user.username,
    createdAt: article.createdAt,
  });

  res.status(201).json({ article: article.toArticleJSONFor(req.user) });
}

async function updateArticle(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug }).populate('author');
  if (!article) return next(new ApiError(404, { article: ['not found'] }));

  if (!article.author._id.equals(req.user._id)) {
    return next(new ApiError(403, { article: ['you can only edit your own articles'] }));
  }

  const { title, description, body, tagList } = req.body.article || {};
  if (title) {
    article.title = title;
    article.slug = generateSlug(title);
  }
  if (description) article.description = description;
  if (body) article.body = body;
  if (tagList) article.tagList = tagList;

  await article.save();

  await cache.invalidatePattern('articles:list:*');
  await cache.invalidatePattern('articles:feed:*');

  res.json({ article: article.toArticleJSONFor(req.user) });
}

async function deleteArticle(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug });
  if (!article) return next(new ApiError(404, { article: ['not found'] }));

  if (!article.author.equals(req.user._id)) {
    return next(new ApiError(403, { article: ['you can only delete your own articles'] }));
  }

  await Comment.deleteMany({ article: article._id });
  await article.deleteOne();

  await cache.invalidatePattern('articles:list:*');
  await cache.invalidatePattern('articles:feed:*');

  res.sendStatus(204);
}

async function favoriteArticle(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug }).populate('author');
  if (!article) return next(new ApiError(404, { article: ['not found'] }));

  const already = article.favoritedBy.some((id) => id.equals(req.user._id));
  if (!already) {
    article.favoritedBy.push(req.user._id);
    await article.save();
    await cache.invalidatePattern('articles:list:*');
  }

  res.json({ article: article.toArticleJSONFor(req.user) });
}

async function unfavoriteArticle(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug }).populate('author');
  if (!article) return next(new ApiError(404, { article: ['not found'] }));

  article.favoritedBy = article.favoritedBy.filter((id) => !id.equals(req.user._id));
  await article.save();
  await cache.invalidatePattern('articles:list:*');

  res.json({ article: article.toArticleJSONFor(req.user) });
}

module.exports = {
  listArticles,
  feedArticles,
  getArticle,
  createArticle,
  updateArticle,
  deleteArticle,
  favoriteArticle,
  unfavoriteArticle,
};
