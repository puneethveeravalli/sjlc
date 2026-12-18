const mongoose = require('mongoose');

const prayerRequestSchema = new mongoose.Schema(
  {
    requesterName: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    requestText: { type: String, required: true },
    isPublic: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['NEW', 'PRAYED_FOR', 'ARCHIVED'],
      default: 'NEW',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PrayerRequest', prayerRequestSchema);