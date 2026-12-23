const crypto = require('node:crypto');
const express = require('express');
const { getCollection } = require('../db/database');
const { requireUser } = require('../middleware/auth');
const sseService = require('../services/sseService');

const router = express.Router();

router.use(requireUser);

// Profile
router.get('/profile', async (req, res, next) => {
  try {
    const user = await getCollection('users').findOne(
      { _id: req.user.id },
      { projection: { _id: 1, phone: 1, email: 1, full_name: 1, dietary_prefs: 1, created_at: 1 } }
    );
    if (!user) return res.status(404).json({ error: 'User not found.' });

    return res.json({
      profile: {
        id: user._id,
        phone: user.phone,
        email: user.email || null,
        fullName: user.full_name,
        dietaryPrefs: user.dietary_prefs || '',
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/profile', async (req, res, next) => {
  try {
    const usersCol = getCollection('users');
    const existing = await usersCol.findOne({ _id: req.user.id });
    if (!existing) return res.status(404).json({ error: 'User not found.' });

    const updates = {
      full_name: req.body?.fullName !== undefined ? String(req.body.fullName).trim() : existing.full_name,
      dietary_prefs: req.body?.dietaryPrefs !== undefined ? String(req.body.dietaryPrefs) : existing.dietary_prefs,
      updated_at: new Date().toISOString(),
    };
    if (req.body?.email !== undefined) {
      const cleaned = String(req.body.email).trim().toLowerCase();
      if (cleaned) updates.email = cleaned;
    }

    await usersCol.updateOne({ _id: existing._id }, { $set: updates });

    const updated = await usersCol.findOne(
      { _id: existing._id },
      { projection: { _id: 1, phone: 1, email: 1, full_name: 1, dietary_prefs: 1 } }
    );

    return res.json({
      profile: {
        id: updated._id,
        phone: updated.phone,
        email: updated.email || null,
        fullName: updated.full_name,
        dietaryPrefs: updated.dietary_prefs || '',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Saved Addresses
router.get('/addresses', async (req, res, next) => {
  try {
    const docs = await getCollection('addresses')
      .find({ user_id: req.user.id })
      .sort({ is_default: -1, created_at: -1 })
      .toArray();

    const addresses = docs.map((a) => ({
      id: a._id,
      label: a.label,
      street: a.street,
      apt: a.apt,
      city: a.city,
      state: a.state,
      zipCode: a.zip_code,
      isDefault: Boolean(a.is_default),
    }));
    return res.json({ addresses });
  } catch (err) {
    return next(err);
  }
});

router.post('/addresses', async (req, res, next) => {
  try {
    const { label, street, apt, city, state, zipCode, isDefault } = req.body || {};
    if (!street || !city || !state || !zipCode) {
      return res.status(400).json({ error: 'Street, city, state, and ZIP code are required.' });
    }

    const col = getCollection('addresses');
    if (isDefault) {
      await col.updateMany({ user_id: req.user.id }, { $set: { is_default: false } });
    }

    const id = crypto.randomUUID();
    await col.insertOne({
      _id: id,
      user_id: req.user.id,
      label: String(label || 'Home'),
      street: String(street).trim(),
      apt: String(apt || '').trim(),
      city: String(city).trim(),
      state: String(state).trim().toUpperCase(),
      zip_code: String(zipCode).trim(),
      is_default: Boolean(isDefault),
      created_at: new Date().toISOString(),
    });

    return res.status(201).json({ id });
  } catch (err) {
    return next(err);
  }
});

router.delete('/addresses/:id', async (req, res, next) => {
  try {
    await getCollection('addresses').deleteOne({ _id: req.params.id, user_id: req.user.id });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// Notifications
router.get('/notifications', async (req, res, next) => {
  try {
    const docs = await getCollection('notifications')
      .find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .limit(30)
      .toArray();

    const notifications = docs.map((n) => ({
      id: n._id,
      orderId: n.order_id,
      tokenNumber: n.token_number,
      title: n.title,
      message: n.message,
      isRead: Boolean(n.is_read),
      createdAt: n.created_at,
    }));

    return res.json({ notifications });
  } catch (err) {
    return next(err);
  }
});

router.post('/notifications/read-all', async (req, res, next) => {
  try {
    await getCollection('notifications').updateMany(
      { user_id: req.user.id },
      { $set: { is_read: true } }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/notifications/stream', (req, res) => {
  return sseService.subscribeUser(req.user.id, res);
});

module.exports = router;
