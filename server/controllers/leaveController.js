const LeaveApplication = require('../models/LeaveApplication');
const AttendanceRecord = require('../models/AttendanceRecord');
const StudentProfile = require('../models/StudentProfile');
const SystemSettings = require('../models/SystemSettings');
const { createNotification } = require('../services/notificationService');

// @desc    Submit leave application
// @route   POST /api/leaves/apply
// @access  Student
const applyLeave = async (req, res) => {
  try {
    const { startDate, endDate, totalDays, reasonCategory, reasonDetails, documentUrl } = req.body;

    if (!startDate || !endDate || !reasonDetails) {
      return res.status(400).json({ success: false, message: 'Start date, end date, and reason details are required.' });
    }

    const application = await LeaveApplication.create({
      student: req.user._id,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      totalDays: Number(totalDays) || 1,
      reasonCategory: reasonCategory || 'medical',
      reasonDetails,
      documentUrl: documentUrl || '',
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully for faculty review.',
      application,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current student's leave applications
// @route   GET /api/leaves/my
// @access  Student
const getMyLeaves = async (req, res) => {
  try {
    const leaves = await LeaveApplication.find({ student: req.user._id })
      .populate('reviewedBy', 'name designation')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: leaves.length, leaves });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all leave applications (for Teacher or Admin review)
// @route   GET /api/leaves
// @access  Teacher, Admin
const getAllLeaves = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;

    const leaves = await LeaveApplication.find(query)
      .populate('student', 'name email avatar phone')
      .populate('reviewedBy', 'name designation')
      .sort({ createdAt: -1 });

    // Also attach student roll numbers and class
    const enhanced = await Promise.all(
      leaves.map(async (l) => {
        const prof = await StudentProfile.findOne({ user: l.student?._id }).populate('classId', 'name code');
        return {
          ...l.toObject(),
          studentRollNumber: prof?.rollNumber || 'N/A',
          studentClass: prof?.classId?.code || 'N/A',
        };
      })
    );

    res.json({ success: true, count: enhanced.length, leaves: enhanced });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Review/Approve/Reject leave application (Correction #5)
// @route   PUT /api/leaves/:id/review
// @access  Teacher, Admin
const reviewLeave = async (req, res) => {
  try {
    const { status, reviewRemarks } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const application = await LeaveApplication.findById(req.params.id).populate('student', 'name email');
    if (!application) {
      return res.status(404).json({ success: false, message: 'Leave application not found.' });
    }

    application.status = status;
    application.reviewRemarks = reviewRemarks || '';
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();
    await application.save();

    // If approved, update existing attendance records within this date range to 'excused_leave'
    // Notice: As per Correction #5, approved leave does NOT automatically become 'present'.
    if (status === 'approved') {
      await AttendanceRecord.updateMany(
        {
          student: application.student._id,
          date: { $gte: application.startDate, $lte: application.endDate },
          status: 'absent',
        },
        {
          $set: {
            status: 'excused_leave',
            remarks: `Excused Leave approved by ${req.user.name}: ${reviewRemarks || 'Official Leave Application'}`,
          },
        }
      );
    }

    // Send notification to student
    await createNotification({
      recipientId: application.student._id,
      senderId: req.user._id,
      type: 'leave_update',
      title: `Leave Application ${status === 'approved' ? 'Approved' : 'Declined'}`,
      message: `Your leave request for ${new Date(application.startDate).toLocaleDateString()} to ${new Date(application.endDate).toLocaleDateString()} has been ${status}. Remarks: ${reviewRemarks || 'None'}`,
      data: { leaveId: application._id, status },
    });

    res.json({
      success: true,
      message: `Leave application successfully marked as ${status}.`,
      application,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  reviewLeave,
};
