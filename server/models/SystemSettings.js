const mongoose = require('mongoose');

const systemSettingsSchema = new mongoose.Schema(
  {
    institutionName: {
      type: String,
      default: 'St. Jude College of Engineering & Technology',
    },
    academicYear: {
      type: String,
      default: '2026-2027',
    },
    currentSemester: {
      type: String,
      default: 'Odd Semester (Fall 2026)',
    },
    // Configurable Attendance Policies (Correction #2)
    attendanceThresholds: {
      minimumRequired: {
        type: Number,
        default: 75,
        min: 0,
        max: 100,
      },
      warningLevel: {
        type: Number,
        default: 65,
        min: 0,
        max: 100,
      },
      criticalLevel: {
        type: Number,
        default: 55,
        min: 0,
        max: 100,
      },
      distinctionLevel: {
        type: Number,
        default: 85,
        min: 0,
        max: 100,
      },
    },
    // Risk Categories
    riskCategories: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        minPercent: { type: Number, required: true },
        maxPercent: { type: Number, required: true },
        color: { type: String, default: '#9C382C' },
        severity: { type: String, enum: ['critical', 'warning', 'safe', 'exemplary'], default: 'warning' },
        suggestedAction: { type: String, default: '' },
      },
    ],
    // Institutional Exam Eligibility Rule (Explicitly Configurable)
    examEligibilityPolicy: {
      enforced: {
        type: Boolean,
        default: true,
      },
      officialNotice: {
        type: String,
        default: 'According to college academic regulations, students falling below the minimum attendance threshold require special deanery condonation to appear in end-semester examinations.',
      },
    },
    // Disciplinary & Parent Escalation Policy
    parentNotificationRules: {
      notifyOnSingleAbsence: {
        type: Boolean,
        default: true,
      },
      notifyOnConsecutiveAbsenceDays: {
        type: Number,
        default: 2,
      },
      notifyOnThresholdBreach: {
        type: Boolean,
        default: true,
      },
      weeklyDigestEnabled: {
        type: Boolean,
        default: true,
      },
      enableSimulatedSmsEmailPreviews: {
        type: Boolean,
        default: true,
      },
    },
    // Leave Policy & Attendance Treatment (Correction #5)
    leavePolicy: {
      approvedLeaveTreatment: {
        type: String,
        enum: ['excused_neutral', 'excused_exempt', 'excused_counted'],
        default: 'excused_neutral',
        // 'excused_neutral': Recorded as Excused Leave; doesn't add to present count. Distinct category.
        // 'excused_exempt': Excluded from total classes conducted when calculating attendance %.
        // 'excused_counted': Counts toward total attended classes if approved.
      },
      requireDoctorNoteAboveDays: {
        type: Number,
        default: 2,
      },
      maxAllowedLeavesPerSemester: {
        type: Number,
        default: 12,
      },
    },
    // CGPA & Grading Configuration
    gradingScale: {
      scaleType: {
        type: String,
        enum: ['10_point', '4_point', 'percentage'],
        default: '10_point',
      },
      gradeBands: [
        {
          grade: { type: String, required: true },
          point: { type: Number, required: true },
          minMarks: { type: Number, required: true },
          maxMarks: { type: Number, required: true },
          label: { type: String, default: '' },
        },
      ],
    },
    // QR Code Security & Attendance Limitations (Correction #4)
    qrSettings: {
      tokenRotationSeconds: {
        type: Number,
        default: 20,
      },
      sessionPinFallbackAllowed: {
        type: Boolean,
        default: true,
      },
      antiProxyDisclaimer: {
        type: String,
        default: 'Notice: Dynamic QR code attendance validates active session membership and timestamp freshness. However, QR scanning alone cannot guarantee physical classroom presence. Faculty verification or spot-checks remain the definitive institution record.',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SystemSettings', systemSettingsSchema);
