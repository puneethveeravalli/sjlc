const mongoose = require('mongoose');

const formSubmissionSchema = new mongoose.Schema(
  {
    formType: {
      type: String,
      enum: ['BAPTISM', 'CONNECT', 'ESL_VOLUNTEER', 'JOB_APPLICATION', 'GENERAL', 'NEWSLETTER', 'ALTAR_FLOWERS', 'MAINTENANCE', 'EXPENSE_VOUCHER', 'ANNOUNCEMENT', 'ENDOWMENT'],
      required: true,
    },
    departmentCode: { type: String, required: true, lowercase: true }, // "church" or "preschool"
    applicantName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String },
    details: { type: mongoose.Schema.Types.Mixed }, // Flexible JSON fields for any form
    notes: { type: String },
    status: { type: String, enum: ['NEW', 'REVIEWED', 'ARCHIVED'], default: 'NEW' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FormSubmission', formSubmissionSchema);