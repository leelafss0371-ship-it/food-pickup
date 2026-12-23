const path = require('node:path');
const express = require('express');
const env = require('./config/env');
const { seedDatabase } = require('./db/seed');
const { securityHelmet, corsMiddleware, apiLimiter } = require('./middleware/security');

const authRoutes = require('./routes/auth');
const menuRoutes = require('./routes/menu');
const bannerRoutes = require('./routes/banners');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/user');

// Initialize & seed MongoDB database on server startup
const app = express();
app.set('trust proxy', 1);

app.use(securityHelmet);
app.use(corsMiddleware);
app.use(express.json({ limit: '2mb' }));
app.use('/api', apiLimiter);

// Serve uploaded images & videos
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'india-mart-usa-backend', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/user', userRoutes);

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

async function startServer() {
  await seedDatabase();
  return app.listen(env.port, () => {
    console.log(`\n🍛 India Mart USA Backend listening on http://localhost:${env.port}\n`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Startup Error]', err);
    process.exit(1);
  });
}

module.exports = app;
module.exports.startServer = startServer;
