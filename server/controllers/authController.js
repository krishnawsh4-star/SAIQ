const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const TeacherProfile = require('../models/TeacherProfile');
const ParentStudentLink = require('../models/ParentStudentLink');

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide both email and password.',
    });
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user || !user.isActive) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials or inactive account.',
    });
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials.',
    });
  }

  user.lastLogin = new Date();
  await user.save();

  // Load relevant profile information based on role
  let profile = null;
  let linkedStudents = [];

  if (user.role === 'student') {
    profile = await StudentProfile.findOne({ user: user._id })
      .populate('classId', 'name code semester department')
      .populate('enrolledSubjects', 'name code credits');
  } else if (user.role === 'teacher') {
    profile = await TeacherProfile.findOne({ user: user._id })
      .populate('assignedClasses', 'name code semester')
      .populate('assignedSubjects', 'name code credits');
  } else if (user.role === 'parent') {
    const links = await ParentStudentLink.find({ parent: user._id })
      .populate({
        path: 'student',
        select: 'name email phone avatar',
      });
    
    // Also fetch the student profiles
    linkedStudents = await Promise.all(
      links.map(async (l) => {
        const sProf = await StudentProfile.findOne({ user: l.student._id })
          .populate('classId', 'name code semester');
        return {
          linkId: l._id,
          student: l.student,
          relationship: l.relationship,
          profile: sProf,
        };
      })
    );
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
    },
    profile,
    linkedStudents,
  });
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  let profile = null;
  let linkedStudents = [];

  if (user.role === 'student') {
    profile = await StudentProfile.findOne({ user: user._id })
      .populate('classId', 'name code semester department')
      .populate('enrolledSubjects', 'name code credits');
  } else if (user.role === 'teacher') {
    profile = await TeacherProfile.findOne({ user: user._id })
      .populate('assignedClasses', 'name code semester')
      .populate('assignedSubjects', 'name code credits');
  } else if (user.role === 'parent') {
    const links = await ParentStudentLink.find({ parent: user._id })
      .populate({
        path: 'student',
        select: 'name email phone avatar',
      });
    linkedStudents = await Promise.all(
      links.map(async (l) => {
        const sProf = await StudentProfile.findOne({ user: l.student._id })
          .populate('classId', 'name code semester');
        return {
          linkId: l._id,
          student: l.student,
          relationship: l.relationship,
          profile: sProf,
        };
      })
    );
  }

  res.json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
    },
    profile,
    linkedStudents,
  });
};

module.exports = { login, getMe };
