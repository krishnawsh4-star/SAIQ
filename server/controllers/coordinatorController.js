const TeacherProfile = require('../models/TeacherProfile');
const Timetable = require('../models/Timetable');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { createNotification } = require('../services/notificationService');

// @desc    Get all faculty members with availability status
// @route   GET /api/coordinator/faculty-availability
// @access  Coordinator, Admin, Teacher
const getFacultyAvailability = async (req, res) => {
  try {
    const profiles = await TeacherProfile.find()
      .populate('user', 'name email phone avatar')
      .populate('assignedSubjects', 'name code')
      .populate('assignedClasses', 'name code');

    const list = profiles.map((p) => ({
      profileId: p._id,
      userId: p.user?._id,
      name: p.user?.name,
      email: p.user?.email,
      phone: p.user?.phone,
      facultyId: p.facultyId,
      department: p.department,
      designation: p.designation,
      availabilityStatus: p.availabilityStatus,
      statusRemarks: p.statusRemarks,
      officeHours: p.officeHours,
      cabinNumber: p.cabinNumber,
      subjects: p.assignedSubjects,
      classes: p.assignedClasses,
    }));

    res.json({ success: true, count: list.length, faculty: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Teacher updates their own availability
// @route   PUT /api/coordinator/my-availability
// @access  Teacher
const updateMyAvailability = async (req, res) => {
  try {
    const { status, remarks } = req.body;

    let profile = await TeacherProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Teacher profile not found.' });
    }

    profile.availabilityStatus = status;
    profile.statusRemarks = remarks || '';
    await profile.save();

    res.json({
      success: true,
      message: `Your status has been updated to '${status}'.`,
      profile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get timetable with substitute assignments & vacancies
// @route   GET /api/coordinator/timetable
// @access  Authenticated
const getTimetable = async (req, res) => {
  try {
    const { day, classId } = req.query;
    const query = {};
    if (day) query.dayOfWeek = day;
    if (classId) query.classId = classId;

    const slots = await Timetable.find(query)
      .populate('classId', 'name code')
      .populate('subject', 'name code')
      .populate('teacher', 'name email')
      .populate('substituteTeacher', 'name email')
      .sort({ dayOfWeek: 1, timeSlot: 1 });

    // Mark slots where assigned teacher is unavailable/on leave
    const teachersOnLeave = await TeacherProfile.find({
      availabilityStatus: { $in: ['on_leave', 'unavailable'] },
    }).distinct('user');

    const leaveSet = new Set(teachersOnLeave.map((id) => id.toString()));

    const enriched = slots.map((s) => {
      const isTeacherAbsent = leaveSet.has(s.teacher?._id?.toString());
      return {
        ...s.toObject(),
        isTeacherAbsent,
        requiresSubstitute: isTeacherAbsent && !s.isSubstituteAssigned,
      };
    });

    res.json({ success: true, count: enriched.length, slots: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Assign substitute teacher for a lecture slot
// @route   POST /api/coordinator/assign-substitute
// @access  Coordinator, Admin
const assignSubstitute = async (req, res) => {
  try {
    const { slotId, substituteTeacherId, remarks } = req.body;

    const slot = await Timetable.findById(slotId)
      .populate('classId', 'name code')
      .populate('subject', 'name code')
      .populate('teacher', 'name email');

    if (!slot) {
      return res.status(404).json({ success: false, message: 'Timetable slot not found.' });
    }

    const substituteUser = await User.findById(substituteTeacherId);
    if (!substituteUser) {
      return res.status(404).json({ success: false, message: 'Substitute teacher not found.' });
    }

    slot.isSubstituteAssigned = true;
    slot.substituteTeacher = substituteTeacherId;
    slot.substituteDate = new Date();
    slot.substituteRemarks = remarks || `Substitute assigned by Academic Coordinator (${req.user.name})`;
    await slot.save();

    // Send notification to the substitute teacher
    await createNotification({
      recipientId: substituteTeacherId,
      senderId: req.user._id,
      type: 'substitute_assigned',
      title: `Substitute Teaching Assignment: ${slot.subject?.code}`,
      message: `You have been allocated as substitute for ${slot.subject?.name} (${slot.classId?.code}) on ${slot.dayOfWeek} at ${slot.timeSlot}.`,
      data: { slotId: slot._id },
    });

    res.json({
      success: true,
      message: `Substitute ${substituteUser.name} assigned successfully.`,
      slot,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Publish institution announcement
// @route   POST /api/coordinator/announcement
// @access  Coordinator, Admin
const publishAnnouncement = async (req, res) => {
  try {
    const { title, message, targetRole } = req.body;

    // Send broadcast notifications to target role or all
    const query = { isActive: true };
    if (targetRole && targetRole !== 'all') {
      query.role = targetRole;
    }

    const targetUsers = await User.find(query);

    for (const u of targetUsers) {
      await createNotification({
        recipientId: u._id,
        senderId: req.user._id,
        type: 'schedule_change',
        title: `Academic Notice: ${title}`,
        message,
        channel: 'in_app',
      });
    }

    res.json({
      success: true,
      message: `Announcement broadcast to ${targetUsers.length} users.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getFacultyAvailability,
  updateMyAvailability,
  getTimetable,
  assignSubstitute,
  publishAnnouncement,
};
