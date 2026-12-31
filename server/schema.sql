-- ============================================================================
-- SAIQ — Smart Attendance IQ
-- Supabase PostgreSQL Schema (16 tables matching existing Mongoose models)
-- Safe to run on an empty Supabase PostgreSQL database.
-- Uses TEXT primary keys so both migrated 24-hex ObjectIds and new UUIDs work.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'parent', 'admin', 'coordinator')),
  phone TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. classes
CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  sections TEXT[] NOT NULL DEFAULT ARRAY['A', 'B']::TEXT[],
  class_teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. subjects
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  credits NUMERIC(5, 2) NOT NULL DEFAULT 4,
  total_planned_hours NUMERIC(6, 2) NOT NULL DEFAULT 50,
  syllabus_topics TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. student_profiles
CREATE TABLE IF NOT EXISTS student_profiles (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  roll_number TEXT NOT NULL UNIQUE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  section TEXT NOT NULL DEFAULT 'A',
  batch_year TEXT NOT NULL DEFAULT '2024-2028',
  enrolled_subject_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  guardian_contact JSONB NOT NULL DEFAULT '{}'::JSONB,
  address TEXT NOT NULL DEFAULT '',
  cgpa NUMERIC(4, 2) NOT NULL DEFAULT 8.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. teacher_profiles
CREATE TABLE IF NOT EXISTS teacher_profiles (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  faculty_id TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT 'Assistant Professor',
  assigned_class_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  assigned_subject_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  availability_status TEXT NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'unavailable', 'on_leave', 'busy')),
  status_remarks TEXT NOT NULL DEFAULT '',
  office_hours TEXT NOT NULL DEFAULT '14:00 - 16:00 (Mon, Wed, Fri)',
  cabin_number TEXT NOT NULL DEFAULT 'Block B, Room 304',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. parent_student_links
CREATE TABLE IF NOT EXISTS parent_student_links (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  parent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL DEFAULT 'Father'
    CHECK (relationship IN ('Father', 'Mother', 'Guardian')),
  is_primary_guardian BOOLEAN NOT NULL DEFAULT TRUE,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_parent_student UNIQUE (parent_id, student_id)
);

-- 7. attendance_sessions
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  session_code TEXT NOT NULL,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_time TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'closed', 'cancelled')),
  qr_secret_token TEXT NOT NULL,
  qr_expiry_timestamp TIMESTAMPTZ NOT NULL,
  lecture_topic TEXT NOT NULL DEFAULT 'Regular Course Lecture',
  room TEXT NOT NULL DEFAULT 'Lecture Hall 101',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. attendance_records
CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  session_id TEXT NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'present'
    CHECK (status IN ('present', 'absent', 'late', 'excused_leave')),
  verification_method TEXT NOT NULL DEFAULT 'dynamic_qr'
    CHECK (verification_method IN ('dynamic_qr', 'session_pin', 'manual_roster', 'admin_correction')),
  marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  remarks TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_attendance_session_student UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_records_student_subject_date
  ON attendance_records (student_id, subject_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_records_class_date
  ON attendance_records (class_id, date);

-- 9. attendance_audit_logs
CREATE TABLE IF NOT EXISTS attendance_audit_logs (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  record_id TEXT NOT NULL REFERENCES attendance_records(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  date TIMESTAMPTZ NOT NULL,
  previous_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  changed_by_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. leave_applications
CREATE TABLE IF NOT EXISTS leave_applications (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  total_days INTEGER NOT NULL CHECK (total_days >= 1),
  reason_category TEXT NOT NULL DEFAULT 'medical'
    CHECK (reason_category IN ('medical', 'academic_event', 'personal', 'emergency')),
  reason_details TEXT NOT NULL,
  document_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  review_remarks TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN (
    'attendance_marked',
    'absence_alert',
    'shortage_warning',
    'continuous_absence',
    'weekly_digest',
    'leave_update',
    'new_resource',
    'schedule_change',
    'substitute_assigned',
    'parent_inquiry'
  )),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::JSONB,
  channel TEXT NOT NULL DEFAULT 'in_app'
    CHECK (channel IN ('in_app', 'sms_simulated', 'email_simulated')),
  is_simulated_alert BOOLEAN NOT NULL DEFAULT FALSE,
  simulated_delivery JSONB NOT NULL DEFAULT '{}'::JSONB,
  deduplication_key TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  requires_acknowledgement BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  acknowledgement_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_is_read
  ON notifications (recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_deduplication_key
  ON notifications (deduplication_key);

-- 12. resources
CREATE TABLE IF NOT EXISTS resources (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  uploaded_by_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL DEFAULT 'document.pdf',
  file_type TEXT NOT NULL DEFAULT 'pdf'
    CHECK (file_type IN ('pdf', 'doc', 'slides', 'code', 'link', 'other')),
  file_size TEXT NOT NULL DEFAULT '1.2 MB',
  class_session_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lecture_topic TEXT NOT NULL DEFAULT 'Lecture Materials',
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  download_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. feedbacks
CREATE TABLE IF NOT EXISTS feedbacks (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  ticket_id TEXT NOT NULL UNIQUE,
  submitted_by_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'attendance_discrepancy'
    CHECK (category IN ('attendance_discrepancy', 'academic_support', 'teaching_feedback', 'facilities', 'other')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  related_subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'under_review', 'resolved')),
  official_response TEXT NOT NULL DEFAULT '',
  responded_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. academic_scores
CREATE TABLE IF NOT EXISTS academic_scores (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  semester INTEGER NOT NULL DEFAULT 5,
  internal1 NUMERIC(6, 2) NOT NULL DEFAULT 0,
  internal2 NUMERIC(6, 2) NOT NULL DEFAULT 0,
  assignment_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  midterm_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  end_sem_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  total_marks NUMERIC(6, 2) NOT NULL CHECK (total_marks >= 0 AND total_marks <= 100),
  grade_letter TEXT NOT NULL DEFAULT 'A',
  grade_point NUMERIC(4, 2) NOT NULL DEFAULT 8,
  credits NUMERIC(5, 2) NOT NULL DEFAULT 4,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_academic_scores_student_subject_semester UNIQUE (student_id, subject_id, semester)
);

-- 15. timetables
CREATE TABLE IF NOT EXISTS timetables (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  day_of_week TEXT NOT NULL
    CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday')),
  time_slot TEXT NOT NULL,
  room TEXT NOT NULL DEFAULT 'Hall 101',
  is_substitute_assigned BOOLEAN NOT NULL DEFAULT FALSE,
  substitute_teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  substitute_date TIMESTAMPTZ,
  substitute_remarks TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. system_settings
CREATE TABLE IF NOT EXISTS system_settings (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  institution_name TEXT NOT NULL DEFAULT 'St. Jude College of Engineering & Technology',
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  current_semester TEXT NOT NULL DEFAULT 'Odd Semester (Fall 2026)',
  attendance_thresholds JSONB NOT NULL DEFAULT '{
    "minimumRequired": 75,
    "warningLevel": 65,
    "criticalLevel": 55,
    "distinctionLevel": 85
  }'::JSONB,
  risk_categories JSONB NOT NULL DEFAULT '[]'::JSONB,
  exam_eligibility_policy JSONB NOT NULL DEFAULT '{
    "enforced": true,
    "officialNotice": "According to college academic regulations, students falling below the minimum attendance threshold require special deanery condonation to appear in end-semester examinations."
  }'::JSONB,
  parent_notification_rules JSONB NOT NULL DEFAULT '{
    "notifyOnSingleAbsence": true,
    "notifyOnConsecutiveAbsenceDays": 2,
    "notifyOnThresholdBreach": true,
    "weeklyDigestEnabled": true,
    "enableSimulatedSmsEmailPreviews": true
  }'::JSONB,
  leave_policy JSONB NOT NULL DEFAULT '{
    "approvedLeaveTreatment": "excused_neutral",
    "requireDoctorNoteAboveDays": 2,
    "maxAllowedLeavesPerSemester": 12
  }'::JSONB,
  grading_scale JSONB NOT NULL DEFAULT '{
    "scaleType": "10_point",
    "gradeBands": []
  }'::JSONB,
  qr_settings JSONB NOT NULL DEFAULT '{
    "tokenRotationSeconds": 20,
    "sessionPinFallbackAllowed": true,
    "antiProxyDisclaimer": "Notice: Dynamic QR code attendance validates active session membership and timestamp freshness. However, QR scanning alone cannot guarantee physical classroom presence. Faculty verification or spot-checks remain the definitive institution record."
  }'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
