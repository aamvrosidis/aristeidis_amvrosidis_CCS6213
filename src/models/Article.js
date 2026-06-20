const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema(
  {
    slug: { type: String, unique: true, index: true },
    title: { type: String, required: [true, "can't be blank"], trim: true },
    description: { type: String, required: [true, "can't be blank"] },
    body: { type: String, required: [true, "can't be blank"] },
    tagList: [{ type: String, trim: true }],
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Favorites are tracked as an array of user ids rather than a separate
    // collection - favoriting is a lightweight, frequently toggled action
    // and the favoritesCount is derived directly from array length.
    favoritedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

// Supports tag-filtered listing and reverse-chronological pagination.
articleSchema.index({ tagList: 1 });
articleSchema.index({ createdAt: -1 });

articleSchema.methods.toArticleJSONFor = function toArticleJSONFor(currentUser) {
  const favorited = currentUser
    ? this.favoritedBy.some((id) => id.equals(currentUser._id))
    : false;

  return {
    slug: this.slug,
    title: this.title,
    description: this.description,
    body: this.body,
    tagList: this.tagList,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    favorited,
    favoritesCount: this.favoritedBy.length,
    author:
      this.author && typeof this.author.toProfileJSONFor === 'function'
        ? this.author.toProfileJSONFor(currentUser)
        : this.author,
  };
};

module.exports = mongoose.model('Article', articleSchema);
