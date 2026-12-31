/**
 * SAIQ — One-Time Safe Importer: Local MongoDB EJSON Backup -> Supabase PostgreSQL
 *
 * Safety Guarantees:
 * - Reads DATABASE_URL from environment variable (never hardcoded, never modifies server/.env).
 * - Uses secure SSL via server/config/pg.js.
 * - Does NOT drop, delete, truncate, or overwrite any existing rows.
 * - Refuses to run if target PostgreSQL tables already contain rows.
 * - Wraps the entire import in a single transaction (all-or-nothing).
 * - Supports --dry-run to validate the backup and check target tables with zero writes.
 *
 * Usage (PowerShell):
 *   $env:DATABASE_URL = "postgresql://..."
 *   node scripts/import-backup-to-pg.js "C:\SAIQ_Backups\saiq_db_2026-12-29_11-28-08" --dry-run
 *   node scripts/import-backup-to-pg.js "C:\SAIQ_Backups\saiq_db_2026-12-29_11-28-08"
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { withTransaction, query, closePG } = require('../config/pg');

const DEFAULT_BACKUP_DIR = 'C:\\SAIQ_Backups\\saiq_db_2026-12-29_11-28-08';

// Minimal pure-JS Canonical Extended JSON decoder (no mongoose dependency needed)
function decodeEjson(value) {
  if (Array.isArray(value)) return value.map(decodeEjson);
  if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 1) {
      const k = keys[0];
      if (k === '$oid') return value.$oid;
      if (k === '$numberInt') return parseInt(value.$numberInt, 10);
      if (k === '$numberLong') return Number(value.$numberLong);
      if (k === '$numberDouble') return parseFloat(value.$numberDouble);
      if (k === '$date') {
        if (typeof value.$date === 'object' && value.$date.$numberLong) {
          return new Date(Number(value.$date.$numberLong));
        }
        return new Date(value.$date);
      }
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = decodeEjson(v);
    }
    return out;
  }
  return value;
}

function loadCollection(backupDir, fileName) {
  const fullPath = path.join(backupDir, fileName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing backup file: ${fullPath}`);
  }
  const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  return decodeEjson(raw);
}

const TABLES_IN_ORDER = [
  { pg: 'users', file: 'users.json' },
  { pg: 'classes', file: 'classes.json' },
  { pg: 'subjects', file: 'subjects.json' },
  { pg: 'student_profiles', file: 'studentprofiles.json' },
  { pg: 'teacher_profiles', file: 'teacherprofiles.json' },
  { pg: 'parent_student_links', file: 'parentstudentlinks.json' },
  { pg: 'attendance_sessions', file: 'attendancesessions.json' },
  { pg: 'attendance_records', file: 'attendancerecords.json' },
  { pg: 'attendance_audit_logs', file: 'attendanceauditlogs.json' },
  { pg: 'leave_applications', file: 'leaveapplications.json' },
  { pg: 'notifications', file: 'notifications.json' },
  { pg: 'resources', file: 'resources.json' },
  { pg: 'feedbacks', file: 'feedbacks.json' },
  { pg: 'academic_scores', file: 'academicscores.json' },
  { pg: 'timetables', file: 'timetables.json' },
  { pg: 'system_settings', file: 'systemsettings.json' },
];

async function insertAll(client, data) {
  for (const d of data.users) {
    await client.query(
      `INSERT INTO users (id, name, email, password, role, phone, avatar, is_active, last_login, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        d._id, d.name, d.email, d.password, d.role,
        d.phone || '', d.avatar || '', d.isActive !== false,
        d.lastLogin || null, d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.classes) {
    await client.query(
      `INSERT INTO classes (id, name, code, department, semester, academic_year, sections, class_teacher_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::text[],$8,$9,$10)`,
      [
        d._id, d.name, d.code, d.department, d.semester,
        d.academicYear || '2026-2027', d.sections || ['A', 'B'],
        d.classTeacher || null, d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.subjects) {
    await client.query(
      `INSERT INTO subjects (id, name, code, class_id, teacher_id, credits, total_planned_hours, syllabus_topics, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::text[],$9,$10)`,
      [
        d._id, d.name, d.code, d.classId, d.teacher,
        d.credits ?? 4, d.totalPlannedHours ?? 50, d.syllabusTopics || [],
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.student_profiles) {
    await client.query(
      `INSERT INTO student_profiles (id, user_id, roll_number, class_id, section, batch_year, enrolled_subject_ids, guardian_contact, address, cgpa, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::text[],$8::jsonb,$9,$10,$11,$12)`,
      [
        d._id, d.user, d.rollNumber, d.classId, d.section || 'A', d.batchYear || '2024-2028',
        d.enrolledSubjects || [], JSON.stringify(d.guardianContact || {}),
        d.address || '', d.cgpa ?? 8.0, d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.teacher_profiles) {
    await client.query(
      `INSERT INTO teacher_profiles (id, user_id, faculty_id, department, designation, assigned_class_ids, assigned_subject_ids, availability_status, status_remarks, office_hours, cabin_number, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::text[],$7::text[],$8,$9,$10,$11,$12,$13)`,
      [
        d._id, d.user, d.facultyId, d.department, d.designation || 'Assistant Professor',
        d.assignedClasses || [], d.assignedSubjects || [],
        d.availabilityStatus || 'available', d.statusRemarks || '',
        d.officeHours || '', d.cabinNumber || '',
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.parent_student_links) {
    await client.query(
      `INSERT INTO parent_student_links (id, parent_id, student_id, relationship, is_primary_guardian, verified_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        d._id, d.parent, d.student, d.relationship || 'Father',
        d.isPrimaryGuardian !== false, d.verifiedAt || new Date(),
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.attendance_sessions) {
    await client.query(
      `INSERT INTO attendance_sessions (id, session_code, subject_id, class_id, teacher_id, date, start_time, end_time, status, qr_secret_token, qr_expiry_timestamp, lecture_topic, room, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        d._id, d.sessionCode, d.subject, d.classId, d.teacher,
        d.date || new Date(), d.startTime || d.date || new Date(), d.endTime || null,
        d.status || 'closed', d.qrSecretToken, d.qrExpiryTimestamp,
        d.lectureTopic || 'Regular Course Lecture', d.room || 'Lecture Hall 101',
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.attendance_records) {
    await client.query(
      `INSERT INTO attendance_records (id, session_id, student_id, subject_id, class_id, date, status, verification_method, marked_at, remarks, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        d._id, d.session, d.student, d.subject, d.classId, d.date,
        d.status, d.verificationMethod || 'dynamic_qr',
        d.markedAt || d.date || new Date(), d.remarks || '',
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.attendance_audit_logs) {
    await client.query(
      `INSERT INTO attendance_audit_logs (id, record_id, student_id, subject_id, date, previous_status, new_status, changed_by_id, reason, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        d._id, d.recordId, d.student, d.subject, d.date,
        d.previousStatus, d.newStatus, d.changedBy, d.reason,
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.leave_applications) {
    await client.query(
      `INSERT INTO leave_applications (id, student_id, start_date, end_date, total_days, reason_category, reason_details, document_url, status, reviewed_by_id, review_remarks, reviewed_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        d._id, d.student, d.startDate, d.endDate, d.totalDays || 1,
        d.reasonCategory || 'medical', d.reasonDetails, d.documentUrl || '',
        d.status || 'pending', d.reviewedBy || null, d.reviewRemarks || '',
        d.reviewedAt || null, d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.notifications) {
    await client.query(
      `INSERT INTO notifications (id, recipient_id, sender_id, type, title, message, data, channel, is_simulated_alert, simulated_delivery, deduplication_key, is_read, requires_acknowledgement, acknowledged, acknowledged_at, acknowledged_by_id, acknowledgement_note, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        d._id, d.recipient, d.sender || null, d.type, d.title, d.message,
        JSON.stringify(d.data || {}), d.channel || 'in_app',
        Boolean(d.isSimulatedAlert), JSON.stringify(d.simulatedDelivery || {}),
        d.deduplicationKey || null, Boolean(d.isRead),
        Boolean(d.requiresAcknowledgement), Boolean(d.acknowledged),
        d.acknowledgedAt || null, d.acknowledgedBy || null, d.acknowledgementNote || '',
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.resources) {
    await client.query(
      `INSERT INTO resources (id, title, description, subject_id, class_id, uploaded_by_id, file_url, file_name, file_type, file_size, class_session_date, lecture_topic, tags, download_count, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::text[],$14,$15,$16)`,
      [
        d._id, d.title, d.description || '', d.subject, d.classId, d.uploadedBy,
        d.fileUrl, d.fileName || 'document.pdf', d.fileType || 'pdf', d.fileSize || '1.2 MB',
        d.classSessionDate || new Date(), d.lectureTopic || 'Lecture Materials',
        d.tags || [], d.downloadCount || 0,
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.feedbacks) {
    await client.query(
      `INSERT INTO feedbacks (id, ticket_id, submitted_by_id, category, subject, description, related_subject_id, status, official_response, responded_by_id, responded_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        d._id, d.ticketId, d.submittedBy, d.category || 'attendance_discrepancy',
        d.subject, d.description, d.relatedSubjectId || null,
        d.status || 'submitted', d.officialResponse || '',
        d.respondedBy || null, d.respondedAt || null,
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.academic_scores) {
    await client.query(
      `INSERT INTO academic_scores (id, student_id, subject_id, semester, internal1, internal2, assignment_score, midterm_marks, end_sem_marks, total_marks, grade_letter, grade_point, credits, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        d._id, d.student, d.subject, d.semester || 5,
        d.internal1 || 0, d.internal2 || 0, d.assignmentScore || 0,
        d.midtermMarks || 0, d.endSemMarks || 0, d.totalMarks,
        d.gradeLetter || 'A', d.gradePoint ?? 8, d.credits ?? 4,
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.timetables) {
    await client.query(
      `INSERT INTO timetables (id, class_id, subject_id, teacher_id, day_of_week, time_slot, room, is_substitute_assigned, substitute_teacher_id, substitute_date, substitute_remarks, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        d._id, d.classId, d.subject, d.teacher, d.dayOfWeek, d.timeSlot,
        d.room || 'Hall 101', Boolean(d.isSubstituteAssigned),
        d.substituteTeacher || null, d.substituteDate || null, d.substituteRemarks || '',
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }

  for (const d of data.system_settings) {
    await client.query(
      `INSERT INTO system_settings (id, institution_name, academic_year, current_semester, attendance_thresholds, risk_categories, exam_eligibility_policy, parent_notification_rules, leave_policy, grading_scale, qr_settings, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13)`,
      [
        d._id, d.institutionName, d.academicYear || '2026-2027',
        d.currentSemester || 'Odd Semester (Fall 2026)',
        JSON.stringify(d.attendanceThresholds || {}),
        JSON.stringify(d.riskCategories || []),
        JSON.stringify(d.examEligibilityPolicy || {}),
        JSON.stringify(d.parentNotificationRules || {}),
        JSON.stringify(d.leavePolicy || {}),
        JSON.stringify(d.gradingScale || {}),
        JSON.stringify(d.qrSettings || {}),
        d.createdAt || new Date(), d.updatedAt || new Date(),
      ]
    );
  }
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const backupDir = args.find((a) => !a.startsWith('--')) || DEFAULT_BACKUP_DIR;

  console.log(`Source Backup: ${backupDir}`);
  console.log(`Mode:          ${isDryRun ? 'DRY RUN (No Writes)' : 'LIVE IMPORT'}\n`);

  const data = {};
  let totalExpected = 0;
  for (const t of TABLES_IN_ORDER) {
    data[t.pg] = loadCollection(backupDir, t.file);
    totalExpected += data[t.pg].length;
    console.log(`  Loaded ${t.pg.padEnd(23)}: ${String(data[t.pg].length).padStart(3)} row(s)`);
  }
  console.log(`Total rows loaded from backup: ${totalExpected}\n`);

  if (!process.env.DATABASE_URL) {
    console.error('[STOP]: DATABASE_URL is not set.');
    process.exitCode = 1;
    return;
  }

  // Ensure schema tables exist and are completely empty
  for (const t of TABLES_IN_ORDER) {
    const { rows } = await query(`SELECT COUNT(*)::int AS cnt FROM ${t.pg}`);
    if (rows[0].cnt > 0) {
      console.error(`[STOP]: Table "${t.pg}" already contains ${rows[0].cnt} row(s). Refusing to overwrite.`);
      process.exitCode = 1;
      return;
    }
  }
  console.log('OK: All 16 target PostgreSQL tables exist and are empty.\n');

  if (isDryRun) {
    console.log('DRY RUN COMPLETE — Zero rows inserted.');
    return;
  }

  await withTransaction(async (client) => {
    await insertAll(client, data);
  });

  console.log('Verification Table:');
  let allMatch = true;
  for (const t of TABLES_IN_ORDER) {
    const { rows } = await query(`SELECT COUNT(*)::int AS cnt FROM ${t.pg}`);
    const match = rows[0].cnt === data[t.pg].length;
    if (!match) allMatch = false;
    console.log(
      `  ${t.pg.padEnd(23)}: expected ${String(data[t.pg].length).padStart(3)}, actual ${String(rows[0].cnt).padStart(3)} -> ${match ? 'OK' : 'MISMATCH'}`
    );
  }

  if (!allMatch) {
    process.exitCode = 1;
    return;
  }
  console.log(`\nSUCCESS: All ${totalExpected} rows imported and verified in Supabase PostgreSQL.`);
}

main()
  .catch((err) => {
    console.error('[IMPORT ERROR]:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePG();
  });
