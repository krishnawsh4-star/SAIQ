const crypto = require('crypto');
const QRCode = require('qrcode');
const { query } = require('../config/pg');
const {
  mapAttendanceSession,
  mapSystemSettings,
  fetchClassesMap,
  fetchSubjectsMap,
} = require('./pgHelpers');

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
  const { rows: sessionRows } = await query(
    'SELECT * FROM attendance_sessions WHERE id = $1 LIMIT 1',
    [sessionId]
  );
  const rawSession = sessionRows[0];
  if (!rawSession || rawSession.status !== 'active') {
    throw new Error('Active session not found or has been closed.');
  }

  const subjectMap = await fetchSubjectsMap([rawSession.subject_id]);
  const session = mapAttendanceSession(rawSession, { subjectMap });

  const { rows: settingsRows } = await query('SELECT * FROM system_settings LIMIT 1');
  const settings = mapSystemSettings(settingsRows[0]);
  const rotationSeconds = settings?.qrSettings?.tokenRotationSeconds || 20;

  const newToken = generateSessionToken(session._id);
  const expiry = new Date(Date.now() + rotationSeconds * 1000);

  await query(
    'UPDATE attendance_sessions SET qr_secret_token = $1, qr_expiry_timestamp = $2, updated_at = NOW() WHERE id = $3',
    [newToken, expiry, session._id]
  );

  // QR payload contains session ID, dynamic token, and session code
  const payload = JSON.stringify({
    sid: session._id,
    tok: newToken,
    pin: session.sessionCode,
    sub: session.subject && session.subject.code ? session.subject.code : '',
    exp: expiry.getTime(),
  });

  const qrDataUrl = await generateQRCodeDataURL(payload);

  return {
    sessionId: session._id,
    sessionCode: session.sessionCode,
    qrDataUrl,
    expiresAt: expiry,
    rotationInterval: rotationSeconds,
    antiProxyDisclaimer:
      settings?.qrSettings?.antiProxyDisclaimer ||
      'Notice: Dynamic QR codes validate active session participation and temporal freshness. Spot checks by faculty remain the definitive institutional attendance authority.',
  };
};

/**
 * Validate submitted QR or PIN for student attendance
 */
const validateAttendanceSubmission = async (sessionId, submittedToken, submittedPin) => {
  const { rows } = await query(
    'SELECT * FROM attendance_sessions WHERE id = $1 LIMIT 1',
    [sessionId]
  );
  const rawSession = rows[0];

  if (!rawSession) {
    return { valid: false, message: 'Invalid attendance session.' };
  }

  const [classMap, subjectMap] = await Promise.all([
    fetchClassesMap([rawSession.class_id]),
    fetchSubjectsMap([rawSession.subject_id]),
  ]);
  const session = mapAttendanceSession(rawSession, { classMap, subjectMap });

  if (session.status !== 'active') {
    return { valid: false, message: 'This attendance session is no longer active.' };
  }

  if (submittedToken) {
    if (session.qrSecretToken !== submittedToken) {
      return { valid: false, message: 'QR Code has expired or rotated. Please scan the current code.' };
    }
    if (new Date() > new Date(session.qrExpiryTimestamp)) {
      return { valid: false, message: 'Session QR token timed out. Refreshing current code.' };
    }
  } else if (submittedPin) {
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
