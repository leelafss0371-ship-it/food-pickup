const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { getCollection } = require('../db/database');
const env = require('../config/env');

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function signAdminToken(user) {
  return jwt.sign(
    { sub: user._id || user.id, role: 'admin', email: user.email },
    env.adminJwtSecret,
    { expiresIn: env.adminTokenTtl }
  );
}

function signUserAccessToken(user) {
  return jwt.sign(
    { sub: user._id || user.id, role: 'user', phone: user.phone },
    env.jwtAccessSecret,
    { expiresIn: env.userAccessTokenTtl }
  );
}

async function createUserRefreshToken(user, meta = {}) {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.userRefreshTokenDays * 24 * 60 * 60 * 1000);

  await getCollection('refresh_tokens').insertOne({
    _id: crypto.randomUUID(),
    user_id: user._id || user.id,
    token_hash: tokenHash,
    user_agent: String(meta.userAgent || '').slice(0, 250),
    ip_address: String(meta.ipAddress || '').slice(0, 64),
    expires_at: expiresAt.toISOString(),
    revoked_at: null,
    created_at: now.toISOString(),
  });

  return { rawToken, expiresAt };
}

async function rotateRefreshToken(rawToken, meta = {}) {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const refreshCol = getCollection('refresh_tokens');
  const record = await refreshCol.findOne({ token_hash: tokenHash });

  if (!record) return null;
  if (record.revoked_at) return null;
  if (new Date(record.expires_at).getTime() <= Date.now()) return null;

  const userDoc = await getCollection('users').findOne({ _id: record.user_id });
  if (!userDoc || userDoc.role !== 'user') return null;

  const nowIso = new Date().toISOString();
  await refreshCol.updateOne({ _id: record._id }, { $set: { revoked_at: nowIso } });

  const user = {
    id: userDoc._id,
    role: userDoc.role,
    phone: userDoc.phone,
    full_name: userDoc.full_name,
    email: userDoc.email,
  };

  const accessToken = signUserAccessToken(user);
  const { rawToken: newRefreshToken, expiresAt } = await createUserRefreshToken(user, meta);

  return { user, accessToken, refreshToken: newRefreshToken, expiresAt };
}

async function revokeRefreshToken(rawToken) {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await getCollection('refresh_tokens').updateOne(
    { token_hash: tokenHash, revoked_at: null },
    { $set: { revoked_at: new Date().toISOString() } }
  );
}

module.exports = {
  hashToken,
  signAdminToken,
  signUserAccessToken,
  createUserRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
};
