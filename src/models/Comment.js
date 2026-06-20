const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    body: { type: String, required: [true, "can't be blank"] },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
  },
  { timestamps: true }
);

commentSchema.methods.toCommentJSONFor = function toCommentJSONFor(currentUser) {
  return {
    id: this._id,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    body: this.body,
    author: this.author.toProfileJSONFor(currentUser),
  };
};

module.exports = mongoose.model('Comment', commentSchema);
