const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { query } = require('../config/pg');
const {
  mapUser,
  mapStudentProfile,
  mapTeacherProfile,
  fetchClassesMap,
  fetchSubjectsMap,
  fetchUsersMap,
} = require('../services/pgHelpers');

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

async function loadRoleContext(user) {
  let profile = null;
  let linkedStudents = [];

  if (user.role === 'student') {
    const { rows } = await query(
      'SELECT * FROM student_profiles WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    if (rows[0]) {
      const [classMap, subjectMap] = await Promise.all([
        fetchClassesMap([rows[0].class_id]),
        fetchSubjectsMap(rows[0].enrolled_subject_ids || []),
      ]);
      profile = mapStudentProfile(rows[0], { classMap, subjectMap });
    }
  } else if (user.role === 'teacher') {
    const { rows } = await query(
      'SELECT * FROM teacher_profiles WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    if (rows[0]) {
      const [classMap, subjectMap] = await Promise.all([
        fetchClassesMap(rows[0].assigned_class_ids || []),
        fetchSubjectsMap(rows[0].assigned_subject_ids || []),
      ]);
      profile = mapTeacherProfile(rows[0], { classMap, subjectMap });
    }
  } else if (user.role === 'parent') {
    const { rows: links } = await query(
      'SELECT * FROM parent_student_links WHERE parent_id = $1',
      [user.id]
    );
    if (links.length > 0) {
      const studentIds = links.map((l) => l.student_id);
      const [studentsMap, sProfRes] = await Promise.all([
        fetchUsersMap(studentIds),
        query('SELECT * FROM student_profiles WHERE user_id = ANY($1::text[])', [studentIds]),
      ]);
      const classMap = await fetchClassesMap(sProfRes.rows.map((sp) => sp.class_id));
      const profByUserId = new Map(
        sProfRes.rows.map((sp) => [sp.user_id, mapStudentProfile(sp, { classMap })])
      );

      linkedStudents = links.map((l) => ({
        linkId: l.id,
        student: studentsMap.get(l.student_id) || null,
        relationship: l.relationship,
        profile: profByUserId.get(l.student_id) || null,
      }));
    }
  }

  return { profile, linkedStudents };
}

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const { rows } = await query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email.trim()]
    );
    const user = mapUser(rows[0], { includePassword: true });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or inactive account.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    await query('UPDATE users SET last_login = NOW(), updated_at = NOW() WHERE id = $1', [user.id]);

    const { profile, linkedStudents } = await loadRoleContext(user);

    res.json({
      success: true,
      token: generateToken(user.id),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
      },
      profile,
      linkedStudents,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT id, name, email, role, phone, avatar, is_active, last_login, created_at, updated_at FROM users WHERE id = $1 LIMIT 1',
      [req.user.id]
    );
    const user = mapUser(rows[0]);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const { profile, linkedStudents } = await loadRoleContext(user);

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
      },
      profile,
      linkedStudents,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { login, getMe };
