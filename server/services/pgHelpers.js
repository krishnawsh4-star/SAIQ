const { query } = require('../config/pg');

const toNum = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isNaN(n) ? fallback : n;
};

const uniqueIds = (ids) => [...new Set((ids || []).filter(Boolean))];

function mapUser(row, { includePassword = false } = {}) {
  if (!row) return null;
  const doc = {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || '',
    avatar: row.avatar || '',
    isActive: row.is_active,
    lastLogin: row.last_login || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePassword) {
    doc.password = row.password;
  }
  return doc;
}

function mapUserRef(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || '',
    avatar: row.avatar || '',
  };
}

function mapClass(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    code: row.code,
    department: row.department,
    semester: toNum(row.semester),
    academicYear: row.academic_year,
    sections: Array.isArray(row.sections) ? row.sections : [],
    classTeacher: row.class_teacher_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapClassRef(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    code: row.code,
    semester: toNum(row.semester),
    department: row.department,
  };
}

function mapSubject(row, { teacherMap, classMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    code: row.code,
    classId: classMap && classMap.has(row.class_id) ? classMap.get(row.class_id) : row.class_id,
    teacher: teacherMap && teacherMap.has(row.teacher_id) ? teacherMap.get(row.teacher_id) : row.teacher_id,
    credits: toNum(row.credits, 4),
    totalPlannedHours: toNum(row.total_planned_hours, 50),
    syllabusTopics: Array.isArray(row.syllabus_topics) ? row.syllabus_topics : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSubjectRef(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    code: row.code,
    credits: toNum(row.credits, 4),
  };
}

function mapStudentProfile(row, { classMap, subjectMap, userMap } = {}) {
  if (!row) return null;
  const enrolledIds = Array.isArray(row.enrolled_subject_ids) ? row.enrolled_subject_ids : [];
  return {
    _id: row.id,
    user: userMap && userMap.has(row.user_id) ? userMap.get(row.user_id) : row.user_id,
    rollNumber: row.roll_number,
    classId: classMap && classMap.has(row.class_id) ? classMap.get(row.class_id) : row.class_id,
    section: row.section,
    batchYear: row.batch_year,
    enrolledSubjects: subjectMap
      ? enrolledIds.map((id) => subjectMap.get(id)).filter(Boolean)
      : enrolledIds,
    guardianContact: row.guardian_contact || {},
    address: row.address || '',
    cgpa: toNum(row.cgpa, 8.0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTeacherProfile(row, { classMap, subjectMap, userMap } = {}) {
  if (!row) return null;
  const classIds = Array.isArray(row.assigned_class_ids) ? row.assigned_class_ids : [];
  const subjectIds = Array.isArray(row.assigned_subject_ids) ? row.assigned_subject_ids : [];
  return {
    _id: row.id,
    user: userMap && userMap.has(row.user_id) ? userMap.get(row.user_id) : row.user_id,
    facultyId: row.faculty_id,
    department: row.department,
    designation: row.designation,
    assignedClasses: classMap
      ? classIds.map((id) => classMap.get(id)).filter(Boolean)
      : classIds,
    assignedSubjects: subjectMap
      ? subjectIds.map((id) => subjectMap.get(id)).filter(Boolean)
      : subjectIds,
    availabilityStatus: row.availability_status,
    statusRemarks: row.status_remarks || '',
    officeHours: row.office_hours || '',
    cabinNumber: row.cabin_number || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapParentStudentLink(row, { parentMap, studentMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    parent: parentMap && parentMap.has(row.parent_id) ? parentMap.get(row.parent_id) : row.parent_id,
    student: studentMap && studentMap.has(row.student_id) ? studentMap.get(row.student_id) : row.student_id,
    relationship: row.relationship,
    isPrimaryGuardian: row.is_primary_guardian,
    verifiedAt: row.verified_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAttendanceSession(row, { subjectMap, classMap, teacherMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    sessionCode: row.session_code,
    subject: subjectMap && subjectMap.has(row.subject_id) ? subjectMap.get(row.subject_id) : row.subject_id,
    classId: classMap && classMap.has(row.class_id) ? classMap.get(row.class_id) : row.class_id,
    teacher: teacherMap && teacherMap.has(row.teacher_id) ? teacherMap.get(row.teacher_id) : row.teacher_id,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time || null,
    status: row.status,
    qrSecretToken: row.qr_secret_token,
    qrExpiryTimestamp: row.qr_expiry_timestamp,
    lectureTopic: row.lecture_topic,
    room: row.room,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAttendanceRecord(row, { sessionMap, studentMap, subjectMap, classMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    session: sessionMap && sessionMap.has(row.session_id) ? sessionMap.get(row.session_id) : row.session_id,
    student: studentMap && studentMap.has(row.student_id) ? studentMap.get(row.student_id) : row.student_id,
    subject: subjectMap && subjectMap.has(row.subject_id) ? subjectMap.get(row.subject_id) : row.subject_id,
    classId: classMap && classMap.has(row.class_id) ? classMap.get(row.class_id) : row.class_id,
    date: row.date,
    status: row.status,
    verificationMethod: row.verification_method,
    markedAt: row.marked_at,
    remarks: row.remarks || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAuditLog(row, { studentMap, subjectMap, userMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    recordId: row.record_id,
    student: studentMap && studentMap.has(row.student_id) ? studentMap.get(row.student_id) : row.student_id,
    subject: subjectMap && subjectMap.has(row.subject_id) ? subjectMap.get(row.subject_id) : row.subject_id,
    date: row.date,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    changedBy: userMap && userMap.has(row.changed_by_id) ? userMap.get(row.changed_by_id) : row.changed_by_id,
    reason: row.reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLeaveApplication(row, { studentMap, reviewerMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    student: studentMap && studentMap.has(row.student_id) ? studentMap.get(row.student_id) : row.student_id,
    startDate: row.start_date,
    endDate: row.end_date,
    totalDays: toNum(row.total_days, 1),
    reasonCategory: row.reason_category,
    reasonDetails: row.reason_details,
    documentUrl: row.document_url || '',
    status: row.status,
    reviewedBy:
      reviewerMap && row.reviewed_by_id && reviewerMap.has(row.reviewed_by_id)
        ? reviewerMap.get(row.reviewed_by_id)
        : row.reviewed_by_id || null,
    reviewRemarks: row.review_remarks || '',
    reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapNotification(row) {
  if (!row) return null;
  return {
    _id: row.id,
    recipient: row.recipient_id,
    sender: row.sender_id || null,
    type: row.type,
    title: row.title,
    message: row.message,
    data: row.data || {},
    channel: row.channel,
    isSimulatedAlert: row.is_simulated_alert,
    simulatedDelivery: row.simulated_delivery || {},
    deduplicationKey: row.deduplication_key || null,
    isRead: row.is_read,
    requiresAcknowledgement: row.requires_acknowledgement,
    acknowledged: row.acknowledged,
    acknowledgedAt: row.acknowledged_at || null,
    acknowledgedBy: row.acknowledged_by_id || null,
    acknowledgementNote: row.acknowledgement_note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapResource(row, { subjectMap, userMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    title: row.title,
    description: row.description || '',
    subject: subjectMap && subjectMap.has(row.subject_id) ? subjectMap.get(row.subject_id) : row.subject_id,
    classId: row.class_id,
    uploadedBy: userMap && userMap.has(row.uploaded_by_id) ? userMap.get(row.uploaded_by_id) : row.uploaded_by_id,
    fileUrl: row.file_url,
    fileName: row.file_name,
    fileType: row.file_type,
    fileSize: row.file_size,
    classSessionDate: row.class_session_date,
    lectureTopic: row.lecture_topic,
    tags: Array.isArray(row.tags) ? row.tags : [],
    downloadCount: toNum(row.download_count, 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFeedback(row, { userMap, subjectMap, responderMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    ticketId: row.ticket_id,
    submittedBy:
      userMap && userMap.has(row.submitted_by_id) ? userMap.get(row.submitted_by_id) : row.submitted_by_id,
    category: row.category,
    subject: row.subject,
    description: row.description,
    relatedSubjectId:
      subjectMap && row.related_subject_id && subjectMap.has(row.related_subject_id)
        ? subjectMap.get(row.related_subject_id)
        : row.related_subject_id || null,
    status: row.status,
    officialResponse: row.official_response || '',
    respondedBy:
      responderMap && row.responded_by_id && responderMap.has(row.responded_by_id)
        ? responderMap.get(row.responded_by_id)
        : row.responded_by_id || null,
    respondedAt: row.responded_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAcademicScore(row, { subjectMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    student: row.student_id,
    subject: subjectMap && subjectMap.has(row.subject_id) ? subjectMap.get(row.subject_id) : row.subject_id,
    semester: toNum(row.semester, 5),
    internal1: toNum(row.internal1),
    internal2: toNum(row.internal2),
    assignmentScore: toNum(row.assignment_score),
    midtermMarks: toNum(row.midterm_marks),
    endSemMarks: toNum(row.end_sem_marks),
    totalMarks: toNum(row.total_marks),
    gradeLetter: row.grade_letter,
    gradePoint: toNum(row.grade_point),
    credits: toNum(row.credits, 4),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTimetable(row, { classMap, subjectMap, userMap } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    classId: classMap && classMap.has(row.class_id) ? classMap.get(row.class_id) : row.class_id,
    subject: subjectMap && subjectMap.has(row.subject_id) ? subjectMap.get(row.subject_id) : row.subject_id,
    teacher: userMap && userMap.has(row.teacher_id) ? userMap.get(row.teacher_id) : row.teacher_id,
    dayOfWeek: row.day_of_week,
    timeSlot: row.time_slot,
    room: row.room,
    isSubstituteAssigned: row.is_substitute_assigned,
    substituteTeacher:
      userMap && row.substitute_teacher_id && userMap.has(row.substitute_teacher_id)
        ? userMap.get(row.substitute_teacher_id)
        : row.substitute_teacher_id || null,
    substituteDate: row.substitute_date || null,
    substituteRemarks: row.substitute_remarks || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSystemSettings(row) {
  if (!row) return null;
  return {
    _id: row.id,
    institutionName: row.institution_name,
    academicYear: row.academic_year,
    currentSemester: row.current_semester,
    attendanceThresholds: row.attendance_thresholds || {},
    riskCategories: Array.isArray(row.risk_categories) ? row.risk_categories : [],
    examEligibilityPolicy: row.exam_eligibility_policy || {},
    parentNotificationRules: row.parent_notification_rules || {},
    leavePolicy: row.leave_policy || {},
    gradingScale: row.grading_scale || {},
    qrSettings: row.qr_settings || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Batch lookup maps for .populate() equivalents
async function fetchUsersMap(ids) {
  const clean = uniqueIds(ids);
  const map = new Map();
  if (clean.length === 0) return map;
  const { rows } = await query(
    'SELECT id, name, email, role, phone, avatar FROM users WHERE id = ANY($1::text[])',
    [clean]
  );
  rows.forEach((r) => map.set(r.id, mapUserRef(r)));
  return map;
}

async function fetchClassesMap(ids) {
  const clean = uniqueIds(ids);
  const map = new Map();
  if (clean.length === 0) return map;
  const { rows } = await query(
    'SELECT id, name, code, semester, department FROM classes WHERE id = ANY($1::text[])',
    [clean]
  );
  rows.forEach((r) => map.set(r.id, mapClassRef(r)));
  return map;
}

async function fetchSubjectsMap(ids) {
  const clean = uniqueIds(ids);
  const map = new Map();
  if (clean.length === 0) return map;
  const { rows } = await query(
    'SELECT id, name, code, credits FROM subjects WHERE id = ANY($1::text[])',
    [clean]
  );
  rows.forEach((r) => map.set(r.id, mapSubjectRef(r)));
  return map;
}

async function fetchSessionsMap(ids) {
  const clean = uniqueIds(ids);
  const map = new Map();
  if (clean.length === 0) return map;
  const { rows } = await query(
    'SELECT id, lecture_topic, room, date, session_code, status FROM attendance_sessions WHERE id = ANY($1::text[])',
    [clean]
  );
  rows.forEach((r) =>
    map.set(r.id, {
      _id: r.id,
      lectureTopic: r.lecture_topic,
      room: r.room,
      date: r.date,
      sessionCode: r.session_code,
      status: r.status,
    })
  );
  return map;
}

module.exports = {
  toNum,
  uniqueIds,
  mapUser,
  mapUserRef,
  mapClass,
  mapClassRef,
  mapSubject,
  mapSubjectRef,
  mapStudentProfile,
  mapTeacherProfile,
  mapParentStudentLink,
  mapAttendanceSession,
  mapAttendanceRecord,
  mapAuditLog,
  mapLeaveApplication,
  mapNotification,
  mapResource,
  mapFeedback,
  mapAcademicScore,
  mapTimetable,
  mapSystemSettings,
  fetchUsersMap,
  fetchClassesMap,
  fetchSubjectsMap,
  fetchSessionsMap,
};
