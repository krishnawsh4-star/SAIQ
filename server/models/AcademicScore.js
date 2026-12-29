const mongoose = require('mongoose');

const academicScoreSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    semester: {
      type: Number,
      required: true,
      default: 5,
    },
    internal1: {
      type: Number,
      default: 0,
    },
    internal2: {
      type: Number,
      default: 0,
    },
    assignmentScore: {
      type: Number,
      default: 0,
    },
    midtermMarks: {
      type: Number,
      default: 0,
    },
    endSemMarks: {
      type: Number,
      default: 0,
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    gradeLetter: {
      type: String,
      default: 'A',
    },
    gradePoint: {
      type: Number,
      default: 8,
    },
    credits: {
      type: Number,
      default: 4,
    },
  },
  { timestamps: true }
);

academicScoreSchema.index({ student: 1, subject: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model('AcademicScore', academicScoreSchema);
