const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    eventDate: { type: Date, required: true },
    startTime: { type: String, default: '' },     // e.g. "4:00pm"
    endTime: { type: String, default: '' },       // e.g. "5:00pm"
    location: { type: String, default: '' },      // e.g. "St. John's Lutheran Church"
    mapUrl: { type: String, default: '' },        // e.g. "https://maps.google.com/?q=..."
    imageUrl: { type: String, default: '' },      // e.g. "/uploads/christmas-concert.png"
    description: { type: String, default: '' },   // Full event description
    departmentCode: { type: String, default: 'church', lowercase: true },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);