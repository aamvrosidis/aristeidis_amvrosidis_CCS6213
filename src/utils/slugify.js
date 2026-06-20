function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Appends a short random suffix to the slugified title so two articles
 * with the same title never collide on the unique `slug` index.
 */
function generateSlug(title) {
  const base = slugify(title) || 'article';
  const suffix = Math.random().toString(36).substring(2, 8);
  return `${base}-${suffix}`;
}

module.exports = { slugify, generateSlug };
