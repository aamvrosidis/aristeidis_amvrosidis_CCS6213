const Article = require('../models/Article');
const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');

async function addComment(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug });
  if (!article) return next(new ApiError(404, { article: ['not found'] }));

  const { body } = req.body.comment || {};
  if (!body) return next(new ApiError(422, { body: ["can't be blank"] }));

  const comment = new Comment({ body, author: req.user._id, article: article._id });
  await comment.save();
  await comment.populate('author');

  res.status(201).json({ comment: comment.toCommentJSONFor(req.user) });
}

async function listComments(req, res, next) {
  const article = await Article.findOne({ slug: req.params.slug });
  if (!article) return next(new ApiError(404, { article: ['not found'] }));

  const comments = await Comment.find({ article: article._id })
    .sort({ createdAt: -1 })
    .populate('author');

  res.json({ comments: comments.map((c) => c.toCommentJSONFor(req.user)) });
}

async function deleteComment(req, res, next) {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return next(new ApiError(404, { comment: ['not found'] }));

  if (!comment.author.equals(req.user._id)) {
    return next(new ApiError(403, { comment: ['you can only delete your own comments'] }));
  }

  await comment.deleteOne();
  res.sendStatus(204);
}

module.exports = { addComment, listComments, deleteComment };
