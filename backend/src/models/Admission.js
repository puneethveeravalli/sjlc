const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema(
  {
    childName: { type: String, required: true },
    childDob: { type: Date, required: true },
    program: { type: String, required: true }, // e.g., "Toddlers", "Pre-K 4"
    parentName: { type: String, required: true },
    parentEmail: { type: String, required: true },
    parentPhone: { type: String, required: true },
    status: {
      type: String,
      enum: ['INQUIRY', 'WAITLIST', 'REGISTERED', 'ARCHIVED'],
      default: 'INQUIRY',
    },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admission', admissionSchema);