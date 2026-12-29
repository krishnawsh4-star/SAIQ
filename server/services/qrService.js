const crypto = require('crypto');
const QRCode = require('qrcode');
const AttendanceSession = require('../models/AttendanceSession');
const SystemSettings = require('../models/SystemSettings');

/**
 * Generate a rotating cryptographically secure secret token
 */
const generateSessionToken = (sessionId) => {
  const nonce = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  return `${sessionId}.${timestamp}.${nonce}`;
};

/**
 * Generate a clean QR code Data URL (pure JS, zero native binaries)
 */
const generateQRCodeDataURL = async (payloadString) => {
  try {
    return await QRCode.toDataURL(payloadString, {
      errorCorrectionLevel: 'M',
      margin: 2,
      scale: 8,
      color: {
        dark: '#252A26', // Modern Academic charcoal
        light: '#FFFFFF', // Modern Academic crisp white
      },
    });
  } catch (err) {
    console.error('QR Code Generation Error:', err);
    throw err;
  }
};

/**
 * Rotate the dynamic QR token for an active session
 */
const rotateSessionQR = async (sessionId) => {
  const session = await AttendanceSession.findById(sessionId).populate('subject', 'name code');
  if (!session || session.status !== 'active') {
    throw new Error('Active session not found or has been closed.');
  }

  const settings = await SystemSettings.findOne();
  const rotationSeconds = settings?.qrSettings?.tokenRotationSeconds || 20;

  const newToken = generateSessionToken(session._id);
  const expiry = new Date(Date.now() + rotationSeconds * 1000);

  session.qrSecretToken = newToken;
  session.qrExpiryTimestamp = expiry;
  await session.save();

  // QR payload contains session ID, dynamic token, and session code
  const payload = JSON.stringify({
    sid: session._id,
    tok: newToken,
    pin: session.sessionCode,
    sub: session.subject ? session.subject.code : '',
    exp: expiry.getTime(),
  });

  const qrDataUrl = await generateQRCodeDataURL(payload);

  return {
    sessionId: session._id,
    sessionCode: session.sessionCode,
    qrDataUrl,
    expiresAt: expiry,
    rotationInterval: rotationSeconds,
    antiProxyDisclaimer: settings?.qrSettings?.antiProxyDisclaimer || 
      'Notice: Dynamic QR codes validate active session participation and temporal freshness. Spot checks by faculty remain the definitive institutional attendance authority.',
  };
};

/**
 * Validate submitted QR or PIN for student attendance
 */
const validateAttendanceSubmission = async (sessionId, submittedToken, submittedPin, studentUser) => {
  const session = await AttendanceSession.findById(sessionId)
    .populate('classId')
    .populate('subject');

  if (!session) {
    return { valid: false, message: 'Invalid attendance session.' };
  }

  if (session.status !== 'active') {
    return { valid: false, message: 'This attendance session is no longer active.' };
  }

  // If token is provided, verify timestamp freshness
  if (submittedToken) {
    if (session.qrSecretToken !== submittedToken) {
      return { valid: false, message: 'QR Code has expired or rotated. Please scan the current code.' };
    }
    if (new Date() > new Date(session.qrExpiryTimestamp)) {
      return { valid: false, message: 'Session QR token timed out. Refreshing current code.' };
    }
  } else if (submittedPin) {
    // If PIN is provided, verify against session code
    if (session.sessionCode.toUpperCase() !== submittedPin.trim().toUpperCase()) {
      return { valid: false, message: 'Incorrect session PIN entered.' };
    }
  } else {
    return { valid: false, message: 'Either a dynamic QR token or valid session PIN must be provided.' };
  }

  return {
    valid: true,
    session,
  };
};

module.exports = {
  generateSessionToken,
  generateQRCodeDataURL,
  rotateSessionQR,
  validateAttendanceSubmission,
};
