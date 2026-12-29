const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    fileName: {
      type: String,
      default: 'document.pdf',
    },
    fileType: {
      type: String,
      enum: ['pdf', 'doc', 'slides', 'code', 'link', 'other'],
      default: 'pdf',
    },
    fileSize: {
      type: String,
      default: '1.2 MB',
    },
    // Crucial for Absence Recovery: link note to specific lecture date
    classSessionDate: {
      type: Date,
      default: Date.now,
    },
    lectureTopic: {
      type: String,
      default: 'Lecture Materials',
    },
    tags: [
      {
        type: String,
      },
    ],
    downloadCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);
