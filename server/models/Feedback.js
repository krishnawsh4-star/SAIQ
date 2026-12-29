const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: ['attendance_discrepancy', 'academic_support', 'teaching_feedback', 'facilities', 'other'],
      required: true,
      default: 'attendance_discrepancy',
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    relatedSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'resolved'],
      default: 'submitted',
    },
    officialResponse: {
      type: String,
      default: '',
    },
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    respondedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
