const ParentStudentLink = require('../models/ParentStudentLink');
const StudentProfile = require('../models/StudentProfile');
const AttendanceRecord = require('../models/AttendanceRecord');
const Notification = require('../models/Notification');
const LeaveApplication = require('../models/LeaveApplication');
const AcademicScore = require('../models/AcademicScore');
const { getStudentAttendanceIntelligence } = require('../services/intelligenceService');
const { createNotification } = require('../services/notificationService');

// @desc    Get linked children for parent
// @route   GET /api/parent/children
// @access  Parent
const getLinkedChildren = async (req, res) => {
  try {
    const links = await ParentStudentLink.find({ parent: req.user._id })
      .populate('student', 'name email phone avatar');

    const childrenData = await Promise.all(
      links.map(async (link) => {
        const studentUser = link.student;
        const profile = await StudentProfile.findOne({ user: studentUser._id })
          .populate('classId', 'name code semester department');

        const intelligence = await getStudentAttendanceIntelligence(studentUser._id);

        // Recent 3 absences
        const recentAbsences = await AttendanceRecord.find({
          student: studentUser._id,
          status: 'absent',
        })
          .populate('subject', 'name code')
          .sort({ date: -1 })
          .limit(3);

        return {
          linkId: link._id,
          studentId: studentUser._id,
          name: studentUser.name,
          email: studentUser.email,
          avatar: studentUser.avatar,
          rollNumber: profile?.rollNumber,
          className: profile?.classId?.name,
          classCode: profile?.classId?.code,
          relationship: link.relationship,
          overallPercentage: intelligence.overallPercentage,
          totalConducted: intelligence.totalConducted,
          totalPresent: intelligence.totalPresent,
          totalAbsent: intelligence.totalAbsent,
          isBelowThreshold: intelligence.isBelowThreshold,
          minimumRequiredThreshold: intelligence.minimumRequiredThreshold,
          subjectBreakdown: intelligence.subjectBreakdown,
          recentAbsences,
        };
      })
    );

    res.json({ success: true, count: childrenData.length, children: childrenData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get parent notifications and alert history (Correction #3)
// @route   GET /api/parent/notifications
// @access  Parent
const getParentNotifications = async (req, res) => {
  try {
    const { channel } = req.query; // 'in_app', 'sms_simulated', or all
    const query = { recipient: req.user._id };
    if (channel) {
      query.channel = channel;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(100);

    const unacknowledgedCount = await Notification.countDocuments({
      recipient: req.user._id,
      requiresAcknowledgement: true,
      acknowledged: false,
    });

    res.json({
      success: true,
      unacknowledgedCount,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Parent acknowledges critical attendance alert (Correction #3)
// @route   POST /api/parent/notifications/:id/acknowledge
// @access  Parent
const acknowledgeAlert = async (req, res) => {
  try {
    const { note } = req.body;
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    notification.acknowledged = true;
    notification.acknowledgedAt = new Date();
    notification.acknowledgedBy = req.user._id;
    notification.acknowledgementNote = note || 'Acknowledged by parent.';
    notification.isRead = true;
    await notification.save();

    res.json({
      success: true,
      message: 'Alert successfully acknowledged and logged for institutional records.',
      notification,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Parent sends direct note/inquiry to college faculty/staff
// @route   POST /api/parent/contact-college
// @access  Parent
const contactCollege = async (req, res) => {
  try {
    const { studentId, subject, message, urgency } = req.body;

    // Verify parent is linked to this student
    const link = await ParentStudentLink.findOne({
      parent: req.user._id,
      student: studentId,
    }).populate('student', 'name');

    if (!link) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Student is not linked to your account.' });
    }

    // In a real system, routes to mentor/coordinator. We create a confirmation notification.
    await createNotification({
      recipientId: req.user._id,
      type: 'parent_inquiry',
      title: `Inquiry Dispatched: ${subject}`,
      message: `Your message regarding ${link.student.name} has been transmitted to the Academic Coordinator office. Reference urgency: ${urgency || 'Normal'}.`,
      data: { studentId, subject, message },
      channel: 'in_app',
    });

    res.status(201).json({
      success: true,
      message: 'Your inquiry has been successfully transmitted to the Academic Department.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getLinkedChildren,
  getParentNotifications,
  acknowledgeAlert,
  contactCollege,
};
