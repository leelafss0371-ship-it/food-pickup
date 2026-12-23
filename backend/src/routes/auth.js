const crypto = require('node:crypto');
const express = require('express');
const { getCollection } = require('../db/database');
const env = require('../config/env');
const { isFirebaseEnabled, verifyFirebaseIdToken } = require('../config/firebase');
const { sendAdminOtpEmail } = require('../services/emailService');
const {
  hashToken,
  signAdminToken,
  signUserAccessToken,
  createUserRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
} = require('../services/tokenService');
const { requireAdmin, requireUser } = require('../middleware/auth');
const { otpLimiter } = require('../middleware/security');

const router = express.Router();

function setRefreshCookie(res, refreshToken, expiresAt) {
  res.cookie('im_refresh_token', refreshToken, {
    httpOnly: true,
    secure: !env.isDev,
    sameSite: env.isDev ? 'lax' : 'strict',
    expires: expiresAt,
    path: '/api/auth',
  });
}

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  }
  return out;
}

function normalizeUsPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (String(raw || '').startsWith('+') && digits.length >= 10) return `+${digits}`;
  return null;
}

// ---------------- ADMIN EMAIL OTP (3-DAY TOKEN) ----------------

router.post('/admin/request-otp', otpLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid admin email is required.' });
    }
    if (!env.adminEmails.includes(email)) {
      return res.status(403).json({ error: 'This email is not authorized for Admin access.' });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

    await getCollection('otp_codes').insertOne({
      _id: crypto.randomUUID(),
      target: email,
      purpose: 'admin_login',
      code_hash: hashToken(otp),
      attempts: 0,
      expires_at: expiresAt.toISOString(),
      used_at: null,
      created_at: now.toISOString(),
    });

    const mailResult = await sendAdminOtpEmail(email, otp);

    return res.json({
      message: mailResult.delivered
        ? 'Verification OTP sent to your admin email.'
        : 'Dev mode: SMTP not configured. Use the preview OTP below or check server console.',
      devOtp: mailResult.devOtp,
      expiresInSeconds: 600,
    });
  } catch (err) {
    console.error('[Admin OTP Request Error]', err);
    return res.status(500).json({ error: 'Failed to send admin OTP.' });
  }
});

router.post('/admin/verify-otp', otpLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP code are required.' });
    }

    const otpCol = getCollection('otp_codes');
    const record = await otpCol.findOne(
      { target: email, purpose: 'admin_login', used_at: null },
      { sort: { created_at: -1 } }
    );

    if (!record) {
      return res.status(400).json({ error: 'No active OTP found. Please request a new code.' });
    }
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
    }

    if (record.code_hash !== hashToken(otp)) {
      await otpCol.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
      return res.status(401).json({ error: 'Invalid OTP code.' });
    }

    const nowIso = new Date().toISOString();
    await otpCol.updateOne({ _id: record._id }, { $set: { used_at: nowIso } });

    const usersCol = getCollection('users');
    let adminUser = await usersCol.findOne({ email, role: 'admin' });
    if (!adminUser) {
      const id = crypto.randomUUID();
      adminUser = {
        _id: id,
        role: 'admin',
        email,
        full_name: 'India Mart Admin',
        dietary_prefs: '',
        created_at: nowIso,
        updated_at: nowIso,
      };
      await usersCol.insertOne(adminUser);
    }

    const token = signAdminToken(adminUser);
    return res.json({
      token,
      expiresIn: env.adminTokenTtl,
      admin: {
        id: adminUser._id,
        email: adminUser.email,
        fullName: adminUser.full_name,
        role: 'admin',
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/admin/me', requireAdmin, async (req, res, next) => {
  try {
    const adminUser = await getCollection('users').findOne(
      { _id: req.admin.id },
      { projection: { _id: 1, email: 1, full_name: 1, role: 1 } }
    );
    if (!adminUser) return res.status(404).json({ error: 'Admin not found' });
    return res.json({
      admin: {
        id: adminUser._id,
        email: adminUser.email,
        fullName: adminUser.full_name,
        role: adminUser.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------- USER MOBILE OTP (FIREBASE + 30-DAY REFRESH TOKEN) ----------------

async function issueUserSession(req, res, user) {
  const accessToken = signUserAccessToken(user);
  const { rawToken: refreshToken, expiresAt } = await createUserRefreshToken(user, {
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });

  setRefreshCookie(res, refreshToken, expiresAt);

  return res.json({
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt.toISOString(),
    user: {
      id: user._id || user.id,
      phone: user.phone,
      fullName: user.full_name,
      email: user.email || null,
      role: 'user',
    },
  });
}

router.get('/config', (_req, res) => {
  return res.json({
    firebaseAuthEnabled: isFirebaseEnabled(),
    devMobileOtpFallback: !isFirebaseEnabled() && env.isDev,
    userRefreshTokenDays: env.userRefreshTokenDays,
    adminTokenTtl: env.adminTokenTtl,
  });
});

router.post('/user/firebase-login', otpLimiter, async (req, res) => {
  try {
    const idToken = String(req.body?.idToken || '').trim();
    const fullNameInput = String(req.body?.fullName || '').trim();
    if (!idToken) {
      return res.status(400).json({ error: 'Firebase idToken is required.' });
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    const phone = normalizeUsPhone(decoded.phone_number);
    if (!phone) {
      return res.status(400).json({ error: 'Verified Firebase token must contain a phone number.' });
    }

    const nowIso = new Date().toISOString();
    const usersCol = getCollection('users');
    let user = await usersCol.findOne({
      role: 'user',
      $or: [{ firebase_uid: decoded.uid }, { phone }],
    });

    if (!user) {
      user = {
        _id: crypto.randomUUID(),
        role: 'user',
        phone,
        firebase_uid: decoded.uid,
        full_name: fullNameInput || 'India Mart Guest',
        dietary_prefs: '',
        created_at: nowIso,
        updated_at: nowIso,
      };
      await usersCol.insertOne(user);
    } else if (!user.firebase_uid || (fullNameInput && !user.full_name)) {
      const nextName = fullNameInput || user.full_name;
      await usersCol.updateOne(
        { _id: user._id },
        { $set: { firebase_uid: decoded.uid, full_name: nextName, updated_at: nowIso } }
      );
      user = await usersCol.findOne({ _id: user._id });
    }

    return await issueUserSession(req, res, user);
  } catch (err) {
    console.error('[Firebase Login Error]', err.message);
    return res.status(401).json({ error: 'Invalid Firebase authentication token.' });
  }
});

// Dev-mode Mobile OTP fallback when Firebase Admin credentials are not yet configured
router.post('/user/dev-otp/request', otpLimiter, async (req, res, next) => {
  try {
    if (isFirebaseEnabled() || !env.isDev) {
      return res.status(400).json({ error: 'Use Firebase Phone Auth on this environment.' });
    }
    const phone = normalizeUsPhone(req.body?.phone);
    if (!phone) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit US phone number.' });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

    await getCollection('otp_codes').insertOne({
      _id: crypto.randomUUID(),
      target: phone,
      purpose: 'user_login',
      code_hash: hashToken(otp),
      attempts: 0,
      expires_at: expiresAt.toISOString(),
      used_at: null,
      created_at: now.toISOString(),
    });

    console.log(`\n[DEV USER MOBILE OTP] Phone: ${phone} | Code: ${otp}\n`);
    return res.json({
      message: 'Dev Mobile OTP generated (configure Firebase credentials for production SMS).',
      phone,
      devOtp: otp,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/user/dev-otp/verify', otpLimiter, async (req, res, next) => {
  try {
    if (isFirebaseEnabled() || !env.isDev) {
      return res.status(400).json({ error: 'Use Firebase Phone Auth on this environment.' });
    }
    const phone = normalizeUsPhone(req.body?.phone);
    const otp = String(req.body?.otp || '').trim();
    const fullNameInput = String(req.body?.fullName || '').trim();

    if (!phone || !otp) {
      return res.status(400).json({ error: 'Phone and OTP are required.' });
    }

    const otpCol = getCollection('otp_codes');
    const record = await otpCol.findOne(
      { target: phone, purpose: 'user_login', used_at: null },
      { sort: { created_at: -1 } }
    );

    if (!record || new Date(record.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ error: 'OTP expired or not found. Request a new code.' });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts.' });
    }
    if (record.code_hash !== hashToken(otp)) {
      await otpCol.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
      return res.status(401).json({ error: 'Invalid OTP code.' });
    }

    const nowIso = new Date().toISOString();
    await otpCol.updateOne({ _id: record._id }, { $set: { used_at: nowIso } });

    const usersCol = getCollection('users');
    let user = await usersCol.findOne({ phone, role: 'user' });
    if (!user) {
      user = {
        _id: crypto.randomUUID(),
        role: 'user',
        phone,
        full_name: fullNameInput || 'India Mart Guest',
        dietary_prefs: '',
        created_at: nowIso,
        updated_at: nowIso,
      };
      await usersCol.insertOne(user);
    } else if (fullNameInput && (!user.full_name || user.full_name === 'India Mart Guest')) {
      await usersCol.updateOne(
        { _id: user._id },
        { $set: { full_name: fullNameInput, updated_at: nowIso } }
      );
      user = await usersCol.findOne({ _id: user._id });
    }

    return await issueUserSession(req, res, user);
  } catch (err) {
    return next(err);
  }
});

// ---------------- 30-DAY REFRESH TOKEN ROTATION & LOGOUT ----------------

router.post('/refresh', async (req, res, next) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = req.body?.refreshToken || cookies.im_refresh_token;
    if (!rawToken) {
      return res.status(401).json({ error: 'Refresh token missing.' });
    }

    const rotated = await rotateRefreshToken(rawToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    if (!rotated) {
      res.clearCookie('im_refresh_token', { path: '/api/auth' });
      return res.status(401).json({ error: 'Refresh token invalid or expired. Please log in again.' });
    }

    setRefreshCookie(res, rotated.refreshToken, rotated.expiresAt);

    return res.json({
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
      refreshExpiresAt: rotated.expiresAt.toISOString(),
      user: {
        id: rotated.user.id,
        phone: rotated.user.phone,
        fullName: rotated.user.full_name,
        email: rotated.user.email || null,
        role: 'user',
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = req.body?.refreshToken || cookies.im_refresh_token;
    if (rawToken) await revokeRefreshToken(rawToken);
    res.clearCookie('im_refresh_token', { path: '/api/auth' });
    return res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/user/me', requireUser, async (req, res, next) => {
  try {
    const user = await getCollection('users').findOne(
      { _id: req.user.id },
      { projection: { _id: 1, phone: 1, email: 1, full_name: 1, dietary_prefs: 1, role: 1 } }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({
      user: {
        id: user._id,
        phone: user.phone,
        email: user.email || null,
        fullName: user.full_name,
        dietaryPrefs: user.dietary_prefs || '',
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
