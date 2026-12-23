process.env.MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'india_mart_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/server');
const { seedDatabase } = require('../src/db/seed');
const { closeDb } = require('../src/db/database');

let server;
let baseUrl;

test.before(async () => {
  await seedDatabase();
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeDb();
});

test('Health & seeded menu / banners / offers', async () => {
  const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
  assert.equal(health.ok, true);

  const menu = await fetch(`${baseUrl}/api/menu`).then((r) => r.json());
  assert.equal(menu.store.pickupOnly, true);
  assert.ok(menu.categories.length >= 5);
  assert.ok(menu.items.length >= 8);
  assert.ok(menu.todaysSpecials.length >= 1);

  const banners = await fetch(`${baseUrl}/api/banners`).then((r) => r.json());
  assert.ok(banners.banners.length >= 1);
  assert.ok(banners.offers.length >= 1);
});

test('Admin Email OTP login (3-day token) & User Mobile OTP (30-day refresh rotation) & Pickup Order Flow', async () => {
  // 1. Admin Email OTP
  const reqOtp = await fetch(`${baseUrl}/api/auth/admin/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@indiamartusa.com' }),
  }).then((r) => r.json());
  assert.ok(reqOtp.devOtp, 'Dev OTP should be returned in test/dev mode');

  const adminLogin = await fetch(`${baseUrl}/api/auth/admin/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@indiamartusa.com', otp: reqOtp.devOtp }),
  }).then((r) => r.json());
  assert.ok(adminLogin.token);
  assert.equal(adminLogin.expiresIn, '3d');
  assert.equal(adminLogin.admin.role, 'admin');

  // 2. User Mobile OTP (dev fallback)
  const userOtpReq = await fetch(`${baseUrl}/api/auth/user/dev-otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '4695550123' }),
  }).then((r) => r.json());
  assert.ok(userOtpReq.devOtp);

  const userLogin = await fetch(`${baseUrl}/api/auth/user/dev-otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '4695550123', otp: userOtpReq.devOtp, fullName: 'Aarav Patel' }),
  }).then((r) => r.json());
  assert.ok(userLogin.accessToken);
  assert.ok(userLogin.refreshToken);

  // 3. Refresh token rotation
  const refreshed = await fetch(`${baseUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: userLogin.refreshToken }),
  }).then((r) => r.json());
  assert.ok(refreshed.accessToken);
  assert.notEqual(refreshed.refreshToken, userLogin.refreshToken);

  // 4. Place Pickup Order
  const menu = await fetch(`${baseUrl}/api/menu`).then((r) => r.json());
  const item = menu.items[0];
  const orderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${refreshed.accessToken}`,
    },
    body: JSON.stringify({
      items: [{ menuItemId: item.id, quantity: 2, spiceLevel: 'Medium', addons: [] }],
      customerName: 'Aarav Patel',
      pickupSlot: 'ASAP',
      tipCents: 200,
    }),
  }).then((r) => r.json());

  assert.ok(orderRes.order.tokenNumber.startsWith('IM-'));
  assert.equal(orderRes.order.orderType, 'pickup');
  assert.equal(orderRes.order.status, 'placed');

  // 5. Admin updates order to Ready -> triggers notification
  const updated = await fetch(`${baseUrl}/api/orders/admin/${orderRes.order.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminLogin.token}`,
    },
    body: JSON.stringify({ status: 'ready', prepTimeMins: 15 }),
  }).then((r) => r.json());
  assert.equal(updated.order.status, 'ready');

  const notifs = await fetch(`${baseUrl}/api/user/notifications`, {
    headers: { Authorization: `Bearer ${refreshed.accessToken}` },
  }).then((r) => r.json());
  assert.ok(notifs.notifications.some((n) => n.tokenNumber === orderRes.order.tokenNumber));
});
