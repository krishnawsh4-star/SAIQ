const SystemSettings = require('../models/SystemSettings');

// @desc    Get system settings & attendance policies
// @route   GET /api/settings
// @access  Public / Authenticated
const getSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = await SystemSettings.create({
        institutionName: 'St. Jude College of Engineering & Technology',
        attendanceThresholds: {
          minimumRequired: 75,
          warningLevel: 65,
          criticalLevel: 55,
          distinctionLevel: 85,
        },
        leavePolicy: {
          approvedLeaveTreatment: 'excused_neutral',
        },
      });
    }
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update system settings & attendance policies (Correction #2 & #5)
// @route   PUT /api/settings
// @access  Admin only
const updateSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = new SystemSettings();
    }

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

    if (institutionName) settings.institutionName = institutionName;
    if (academicYear) settings.academicYear = academicYear;
    if (currentSemester) settings.currentSemester = currentSemester;
    if (attendanceThresholds) settings.attendanceThresholds = attendanceThresholds;
    if (riskCategories) settings.riskCategories = riskCategories;
    if (examEligibilityPolicy) settings.examEligibilityPolicy = examEligibilityPolicy;
    if (parentNotificationRules) settings.parentNotificationRules = parentNotificationRules;
    if (leavePolicy) settings.leavePolicy = leavePolicy;
    if (gradingScale) settings.gradingScale = gradingScale;
    if (qrSettings) settings.qrSettings = qrSettings;

    await settings.save();
    res.json({
      success: true,
      message: 'Institutional settings and attendance policies updated successfully.',
      settings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getSettings, updateSettings };
