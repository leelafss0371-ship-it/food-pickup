require('dotenv').config();

const parseEmails = (raw) =>
  (raw || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') !== 'production',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
  mongodbDbName: process.env.MONGODB_DB_NAME || 'india_mart',

  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || 'dev-admin-secret',

  adminTokenTtl: process.env.ADMIN_TOKEN_TTL || '3d',
  userAccessTokenTtl: process.env.USER_ACCESS_TOKEN_TTL || '15m',
  userRefreshTokenDays: Number(process.env.USER_REFRESH_TOKEN_DAYS || 30),

  adminEmails: parseEmails(process.env.ADMIN_EMAILS || 'admin@indiamartusa.com'),

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"India Mart USA" <no-reply@indiamartusa.com>',
  },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
  },

  store: {
    name: process.env.STORE_NAME || 'India Mart Restaurant & Halal Grill',
    address: process.env.STORE_ADDRESS || '4210 Oakwood Blvd, Suite 104, Dallas, TX 75219',
    phone: process.env.STORE_PHONE || '+1 (469) 555-0192',
    taxRate: Number(process.env.US_TAX_RATE || 0.0825),
    currency: 'USD',
  },
};

module.exports = env;
