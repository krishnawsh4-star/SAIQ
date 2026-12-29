const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const TeacherProfile = require('../models/TeacherProfile');
const ParentStudentLink = require('../models/ParentStudentLink');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

// @desc    Get all users filtered by role
// @route   GET /api/users
// @access  Admin
const getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const query = {};
    if (role) query.role = role;

    const users = await User.find(query).select('-password').sort({ name: 1 });

    const enriched = await Promise.all(
      users.map(async (u) => {
        let meta = null;
        if (u.role === 'student') {
          meta = await StudentProfile.findOne({ user: u._id }).populate('classId', 'name code');
        } else if (u.role === 'teacher') {
          meta = await TeacherProfile.findOne({ user: u._id });
        } else if (u.role === 'parent') {
          const links = await ParentStudentLink.find({ parent: u._id }).populate('student', 'name email');
          meta = { links };
        }
        return {
          ...u.toObject(),
          meta,
        };
      })
    );

    res.json({ success: true, count: enriched.length, users: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Link parent with student (Admin)
// @route   POST /api/users/link-parent
// @access  Admin
const linkParentStudent = async (req, res) => {
  try {
    const { parentId, studentId, relationship } = req.body;

    const link = await ParentStudentLink.findOneAndUpdate(
      { parent: parentId, student: studentId },
      { relationship: relationship || 'Father', verifiedAt: new Date() },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: 'Parent linked with student successfully.',
      link,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get classes and subjects for selectors
// @route   GET /api/users/academic-structure
// @access  Authenticated
const getAcademicStructure = async (req, res) => {
  try {
    const classes = await Class.find().sort({ semester: 1, name: 1 });
    const subjects = await Subject.find().populate('teacher', 'name email').populate('classId', 'name code');

    res.json({ success: true, classes, subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getUsers,
  linkParentStudent,
  getAcademicStructure,
};
