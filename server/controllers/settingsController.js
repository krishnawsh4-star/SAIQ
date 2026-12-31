const { query } = require('../config/pg');
const { mapSystemSettings } = require('../services/pgHelpers');

async function getOrCreateSettingsRow() {
  const { rows } = await query('SELECT * FROM system_settings LIMIT 1');
  if (rows.length > 0) return rows[0];

  const defaultThresholds = {
    minimumRequired: 75,
    warningLevel: 65,
    criticalLevel: 55,
    distinctionLevel: 85,
  };
  const defaultLeavePolicy = {
    approvedLeaveTreatment: 'excused_neutral',
    requireDoctorNoteAboveDays: 2,
    maxAllowedLeavesPerSemester: 12,
  };

  const { rows: inserted } = await query(
    `INSERT INTO system_settings (institution_name, attendance_thresholds, leave_policy)
     VALUES ($1, $2::jsonb, $3::jsonb)
     RETURNING *`,
    [
      'St. Jude College of Engineering & Technology',
      JSON.stringify(defaultThresholds),
      JSON.stringify(defaultLeavePolicy),
    ]
  );
  return inserted[0];
}

// @desc    Get system settings & attendance policies
// @route   GET /api/settings
// @access  Public / Authenticated
const getSettings = async (req, res) => {
  try {
    const row = await getOrCreateSettingsRow();
    res.json({ success: true, settings: mapSystemSettings(row) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update system settings & attendance policies
// @route   PUT /api/settings
// @access  Admin only
const updateSettings = async (req, res) => {
  try {
    const current = await getOrCreateSettingsRow();
    const {
      institutionName,
      academicYear,
      currentSemester,
      attendanceThresholds,
      riskCategories,
      examEligibilityPolicy,
      parentNotificationRules,
      leavePolicy,
      gradingScale,
      qrSettings,
    } = req.body;

    const { rows } = await query(
      `UPDATE system_settings SET
        institution_name = $1,
        academic_year = $2,
        current_semester = $3,
        attendance_thresholds = $4::jsonb,
        risk_categories = $5::jsonb,
        exam_eligibility_policy = $6::jsonb,
        parent_notification_rules = $7::jsonb,
        leave_policy = $8::jsonb,
        grading_scale = $9::jsonb,
        qr_settings = $10::jsonb,
        updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        institutionName || current.institution_name,
        academicYear || current.academic_year,
        currentSemester || current.current_semester,
        JSON.stringify(attendanceThresholds || current.attendance_thresholds),
        JSON.stringify(riskCategories || current.risk_categories),
        JSON.stringify(examEligibilityPolicy || current.exam_eligibility_policy),
        JSON.stringify(parentNotificationRules || current.parent_notification_rules),
        JSON.stringify(leavePolicy || current.leave_policy),
        JSON.stringify(gradingScale || current.grading_scale),
        JSON.stringify(qrSettings || current.qr_settings),
        current.id,
      ]
    );

    res.json({
      success: true,
      message: 'Institutional settings and attendance policies updated successfully.',
      settings: mapSystemSettings(rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getSettings, updateSettings };
