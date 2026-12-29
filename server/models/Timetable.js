const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dayOfWeek: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    room: {
      type: String,
      default: 'Hall 101',
    },
    isSubstituteAssigned: {
      type: Boolean,
      default: false,
    },
    substituteTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    substituteDate: {
      type: Date,
    },
    substituteRemarks: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Timetable', timetableSchema);
