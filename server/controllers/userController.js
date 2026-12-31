const { query } = require('../config/pg');
const {
  mapUser,
  mapClass,
  mapSubject,
  mapStudentProfile,
  mapTeacherProfile,
  mapParentStudentLink,
  fetchClassesMap,
  fetchUsersMap,
} = require('../services/pgHelpers');

// @desc    Get all users filtered by role
// @route   GET /api/users
// @access  Admin
const getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const params = [];
    let sql =
      'SELECT id, name, email, role, phone, avatar, is_active, last_login, created_at, updated_at FROM users';
    if (role) {
      params.push(role);
      sql += ' WHERE role = $1';
    }
    sql += ' ORDER BY name ASC';

    const { rows: userRows } = await query(sql, params);
    const users = userRows.map((r) => mapUser(r));

    const studentIds = users.filter((u) => u.role === 'student').map((u) => u._id);
    const teacherIds = users.filter((u) => u.role === 'teacher').map((u) => u._id);
    const parentIds = users.filter((u) => u.role === 'parent').map((u) => u._id);

    const [sProfRes, tProfRes, linkRes] = await Promise.all([
      studentIds.length
        ? query('SELECT * FROM student_profiles WHERE user_id = ANY($1::text[])', [studentIds])
        : Promise.resolve({ rows: [] }),
      teacherIds.length
        ? query('SELECT * FROM teacher_profiles WHERE user_id = ANY($1::text[])', [teacherIds])
        : Promise.resolve({ rows: [] }),
      parentIds.length
        ? query('SELECT * FROM parent_student_links WHERE parent_id = ANY($1::text[])', [parentIds])
        : Promise.resolve({ rows: [] }),
    ]);

    const [classMap, linkedStudentsMap] = await Promise.all([
      fetchClassesMap(sProfRes.rows.map((sp) => sp.class_id)),
      fetchUsersMap(linkRes.rows.map((l) => l.student_id)),
    ]);

    const studentMetaMap = new Map(
      sProfRes.rows.map((sp) => [sp.user_id, mapStudentProfile(sp, { classMap })])
    );
    const teacherMetaMap = new Map(
      tProfRes.rows.map((tp) => [tp.user_id, mapTeacherProfile(tp)])
    );
    const linksByParent = new Map();
    for (const l of linkRes.rows) {
      if (!linksByParent.has(l.parent_id)) linksByParent.set(l.parent_id, []);
      linksByParent.get(l.parent_id).push(
        mapParentStudentLink(l, { studentMap: linkedStudentsMap })
      );
    }

    const enriched = users.map((u) => {
      let meta = null;
      if (u.role === 'student') {
        meta = studentMetaMap.get(u._id) || null;
      } else if (u.role === 'teacher') {
        meta = teacherMetaMap.get(u._id) || null;
      } else if (u.role === 'parent') {
        meta = { links: linksByParent.get(u._id) || [] };
      }
      return { ...u, meta };
    });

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

    const { rows } = await query(
      `INSERT INTO parent_student_links (parent_id, student_id, relationship, verified_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (parent_id, student_id)
       DO UPDATE SET relationship = EXCLUDED.relationship, verified_at = NOW(), updated_at = NOW()
       RETURNING *`,
      [parentId, studentId, relationship || 'Father']
    );

    res.json({
      success: true,
      message: 'Parent linked with student successfully.',
      link: mapParentStudentLink(rows[0]),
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
    const [classRes, subjectRes] = await Promise.all([
      query('SELECT * FROM classes ORDER BY semester ASC, name ASC'),
      query('SELECT * FROM subjects ORDER BY code ASC'),
    ]);

    const [teacherMap, classMap] = await Promise.all([
      fetchUsersMap(subjectRes.rows.map((s) => s.teacher_id)),
      fetchClassesMap(subjectRes.rows.map((s) => s.class_id)),
    ]);

    const classes = classRes.rows.map(mapClass);
    const subjects = subjectRes.rows.map((s) => mapSubject(s, { teacherMap, classMap }));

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
