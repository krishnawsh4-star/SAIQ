const mongoose = require('mongoose');

const teacherProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    facultyId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    department: {
      type: String,
      required: true,
    },
    designation: {
      type: String,
      default: 'Assistant Professor',
    },
    assignedClasses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
      },
    ],
    assignedSubjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
      },
    ],
    availabilityStatus: {
      type: String,
      enum: ['available', 'unavailable', 'on_leave', 'busy'],
      default: 'available',
    },
    statusRemarks: {
      type: String,
      default: '',
    },
    officeHours: {
      type: String,
      default: '14:00 - 16:00 (Mon, Wed, Fri)',
    },
    cabinNumber: {
      type: String,
      default: 'Block B, Room 304',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TeacherProfile', teacherProfileSchema);
