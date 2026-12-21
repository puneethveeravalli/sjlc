const mongoose = require('mongoose');

const contentPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'SERMON',
        'BLOG',
        'ANNOUNCEMENT',
        'NEWSLETTER',
        'CURRICULUM',
        'BULLETIN',
        'STAFF',
        'RESOURCE',
      ],
      required: true,
    },
    body: { type: String, required: true },
    mediaUrl: { type: String }, // Audio/Video link for sermons or PDF link for newsletters
    speakerOrAuthor: { type: String, default: '' },
    slug: { type: String, lowercase: true, trim: true },
    series: { type: String, trim: true, default: '' },
    scripture: { type: String, trim: true, default: '' },
    topic: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' }, // e.g. The Third Sunday in Advent
    summary: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    publishedDate: { type: Date },
    publishedAt: { type: Date, default: Date.now },
    featured: { type: Boolean, default: false },
    departmentCode: {
      type: String,
      required: true,
      lowercase: true, // "church" or "preschool"
    },
    isPublished: { type: Boolean, default: false },
    membersOnly: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

contentPostSchema.index({ departmentCode: 1, category: 1, isPublished: 1, createdAt: -1 });
contentPostSchema.index(
  { departmentCode: 1, slug: 1 },
  { unique: true, partialFilterExpression: { slug: { $type: 'string' } } }
);

module.exports = mongoose.model('ContentPost', contentPostSchema);