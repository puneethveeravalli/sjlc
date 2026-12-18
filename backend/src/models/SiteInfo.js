const mongoose = require('mongoose');

const siteInfoSchema = new mongoose.Schema(
  {
    sectionKey: { type: String, required: true, unique: true }, // e.g., "church_about", "preschool_about"
    title: { type: String, required: true },
    content: { type: String, required: true },
    contactEmail: { type: String },
    contactPhone: { type: String },
    scheduleText: { type: String },
    departmentCode: { type: String, required: true, lowercase: true }, // "church" or "preschool"
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SiteInfo', siteInfoSchema);
