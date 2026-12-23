const crypto = require('node:crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const { getCollection } = require('../db/database');
const env = require('../config/env');
const { requireUser, requireAdmin } = require('../middleware/auth');
const sseService = require('../services/sseService');

const router = express.Router();

async function generateDailyTokenNumber() {
  const today = new Date().toISOString().slice(0, 10);
  const count = await getCollection('orders').countDocuments({ order_date: today });
  const seq = 101 + Number(count || 0);
  return { tokenNumber: `IM-${seq}`, orderDate: today };
}

function hydrateOrder(order) {
  if (!order) return null;
  const items = (Array.isArray(order.items) ? order.items : []).map((it) => ({
    id: it.id || it._id,
    menuItemId: it.menu_item_id,
    itemName: it.item_name,
    quantity: it.quantity,
    unitPriceCents: it.unit_price_cents,
    spiceLevel: it.spice_level,
    addons: Array.isArray(it.addons) ? it.addons : [],
    specialInstructions: it.special_instructions,
    lineTotalCents: it.line_total_cents,
  }));

  return {
    id: order._id,
    tokenNumber: order.token_number,
    orderDate: order.order_date,
    userId: order.user_id,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    orderType: order.order_type,
    pickupSlot: order.pickup_slot,
    status: order.status,
    prepTimeMins: order.prep_time_mins,
    estimatedReadyAt: order.estimated_ready_at,
    subtotalCents: order.subtotal_cents,
    discountCents: order.discount_cents,
    taxCents: order.tax_cents,
    tipCents: order.tip_cents,
    totalCents: order.total_cents,
    promoCode: order.promo_code,
    specialInstructions: order.special_instructions,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items,
  };
}

// Place a Pickup-Only Order
router.post('/', requireUser, async (req, res, next) => {
  try {
    const { items, customerName, pickupSlot, tipCents, promoCode, specialInstructions } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item.' });
    }

    const usersCol = getCollection('users');
    const user = await usersCol.findOne({ _id: req.user.id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const menuCol = getCollection('menu_items');
    let subtotalCents = 0;
    let maxPrepMins = 15;
    const resolvedItems = [];

    for (const cartItem of items) {
      const dbItem = await menuCol.findOne({ _id: cartItem.menuItemId, is_available: true });
      if (!dbItem) {
        return res.status(400).json({ error: `Menu item unavailable: ${cartItem.itemName || cartItem.menuItemId}` });
      }

      const qty = Math.max(1, Math.min(50, Number(cartItem.quantity || 1)));
      const basePrice = dbItem.is_todays_special && dbItem.special_price_cents
        ? dbItem.special_price_cents
        : dbItem.price_cents;

      const validAddons = Array.isArray(dbItem.addons) ? dbItem.addons : [];
      const selectedAddons = [];
      let addonsTotal = 0;
      for (const reqAddonName of Array.isArray(cartItem.addons) ? cartItem.addons : []) {
        const found = validAddons.find((a) => a.name === reqAddonName);
        if (found) {
          selectedAddons.push(found);
          addonsTotal += found.price_cents;
        }
      }

      const unitPriceCents = basePrice + addonsTotal;
      const lineTotalCents = unitPriceCents * qty;
      subtotalCents += lineTotalCents;
      if (dbItem.prep_time_mins > maxPrepMins) maxPrepMins = dbItem.prep_time_mins;

      resolvedItems.push({
        id: crypto.randomUUID(),
        menu_item_id: dbItem._id,
        item_name: dbItem.name,
        quantity: qty,
        unit_price_cents: unitPriceCents,
        spice_level: String(cartItem.spiceLevel || 'Medium'),
        addons: selectedAddons,
        special_instructions: String(cartItem.specialInstructions || ''),
        line_total_cents: lineTotalCents,
      });
    }

    let discountCents = 0;
    let appliedPromo = '';
    if (promoCode) {
      const offer = await getCollection('festival_offers').findOne({
        promo_code: String(promoCode).trim().toUpperCase(),
        is_active: true,
      });
      if (offer && subtotalCents >= offer.min_order_cents) {
        appliedPromo = offer.promo_code;
        discountCents = offer.discount_type === 'percent'
          ? Math.round((subtotalCents * offer.discount_value) / 100)
          : Math.min(offer.discount_value, subtotalCents);
      }
    }

    const taxableCents = Math.max(0, subtotalCents - discountCents);
    const taxCents = Math.round(taxableCents * env.store.taxRate);
    const safeTipCents = Math.max(0, Math.round(Number(tipCents || 0)));
    const totalCents = taxableCents + taxCents + safeTipCents;

    const { tokenNumber, orderDate } = await generateDailyTokenNumber();
    const orderId = crypto.randomUUID();
    const now = new Date();
    const nowIso = now.toISOString();
    const estimatedReadyAt = new Date(now.getTime() + maxPrepMins * 60 * 1000).toISOString();
    const finalName = String(customerName || user.full_name || 'Guest').trim();

    if (finalName && user.full_name === 'India Mart Guest') {
      await usersCol.updateOne(
        { _id: user._id },
        { $set: { full_name: finalName, updated_at: nowIso } }
      );
    }

    const orderDoc = {
      _id: orderId,
      token_number: tokenNumber,
      order_date: orderDate,
      user_id: user._id,
      customer_name: finalName,
      customer_phone: user.phone,
      order_type: 'pickup',
      pickup_slot: String(pickupSlot || 'ASAP'),
      status: 'placed',
      prep_time_mins: maxPrepMins,
      estimated_ready_at: estimatedReadyAt,
      subtotal_cents: subtotalCents,
      discount_cents: discountCents,
      tax_cents: taxCents,
      tip_cents: safeTipCents,
      total_cents: totalCents,
      promo_code: appliedPromo,
      special_instructions: String(specialInstructions || ''),
      items: resolvedItems,
      created_at: nowIso,
      updated_at: nowIso,
    };

    await getCollection('orders').insertOne(orderDoc);

    const hydrated = hydrateOrder(orderDoc);
    sseService.emitNewOrderToAdmin(hydrated);

    return res.status(201).json({ order: hydrated });
  } catch (err) {
    return next(err);
  }
});

// User's own orders
router.get('/my', requireUser, async (req, res, next) => {
  try {
    const rows = await getCollection('orders')
      .find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .limit(50)
      .toArray();
    return res.json({ orders: rows.map(hydrateOrder) });
  } catch (err) {
    return next(err);
  }
});

// Admin list all orders
router.get('/admin/all', requireAdmin, async (req, res, next) => {
  try {
    const status = req.query.status;
    const filter = status && status !== 'all' ? { status } : {};
    const rows = await getCollection('orders')
      .find(filter)
      .sort({ created_at: -1 })
      .limit(100)
      .toArray();
    return res.json({ orders: rows.map(hydrateOrder) });
  } catch (err) {
    return next(err);
  }
});

// Admin SSE stream
router.get('/admin/stream', requireAdmin, (_req, res) => {
  sseService.subscribeAdmin(res);
});

// Admin update order status & preparing time
router.patch('/admin/:id', requireAdmin, async (req, res, next) => {
  try {
    const ordersCol = getCollection('orders');
    const existing = await ordersCol.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    const allowedStatuses = new Set(['placed', 'confirmed', 'preparing', 'ready', 'picked_up', 'cancelled']);
    const nextStatus = req.body?.status && allowedStatuses.has(req.body.status) ? req.body.status : existing.status;
    const nextPrepMins = req.body?.prepTimeMins !== undefined ? Number(req.body.prepTimeMins) : existing.prep_time_mins;

    const now = new Date();
    const nowIso = now.toISOString();
    let nextEstimatedReady = existing.estimated_ready_at;
    if (req.body?.prepTimeMins !== undefined || nextStatus === 'preparing' || nextStatus === 'confirmed') {
      nextEstimatedReady = new Date(now.getTime() + nextPrepMins * 60 * 1000).toISOString();
    }
    if (nextStatus === 'ready') {
      nextEstimatedReady = nowIso;
    }

    await ordersCol.updateOne(
      { _id: existing._id },
      {
        $set: {
          status: nextStatus,
          prep_time_mins: nextPrepMins,
          estimated_ready_at: nextEstimatedReady,
          updated_at: nowIso,
        },
      }
    );

    const updated = await ordersCol.findOne({ _id: existing._id });
    sseService.emitOrderUpdate(updated);

    // Send notification to user when order is Ready for Pickup (or Confirmed)
    if (nextStatus !== existing.status && (nextStatus === 'ready' || nextStatus === 'confirmed' || nextStatus === 'preparing')) {
      const messages = {
        confirmed: `Order ${updated.token_number} confirmed! Estimated prep time: ${updated.prep_time_mins} mins.`,
        preparing: `Chef has started preparing Order ${updated.token_number}. Ready in ~${updated.prep_time_mins} mins.`,
        ready: `Order ${updated.token_number} is READY FOR PICKUP at India Mart counter!`,
      };
      const notif = {
        _id: crypto.randomUUID(),
        user_id: updated.user_id,
        order_id: updated._id,
        token_number: updated.token_number,
        title: nextStatus === 'ready' ? `Order ${updated.token_number} Ready!` : `Order ${updated.token_number} Update`,
        message: messages[nextStatus],
        is_read: false,
        created_at: nowIso,
      };

      await getCollection('notifications').insertOne(notif);

      sseService.emitUserNotification(updated.user_id, {
        id: notif._id,
        orderId: notif.order_id,
        tokenNumber: notif.token_number,
        title: notif.title,
        message: notif.message,
        isRead: false,
        createdAt: notif.created_at,
      });
    }

    return res.json({ order: hydrateOrder(updated) });
  } catch (err) {
    return next(err);
  }
});

// Single order detail (user owner or admin)
router.get('/:id', async (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
    if (!token) return res.status(401).json({ error: 'Authentication required' });

    const order = await getCollection('orders').findOne({ _id: req.params.id });
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    try {
      const userPayload = jwt.verify(token, env.jwtAccessSecret);
      if (userPayload.sub === order.user_id) {
        return res.json({ order: hydrateOrder(order) });
      }
    } catch (_) {}

    try {
      const adminPayload = jwt.verify(token, env.adminJwtSecret);
      if (adminPayload.role === 'admin') {
        return res.json({ order: hydrateOrder(order) });
      }
    } catch (_) {}

    return res.status(403).json({ error: 'Not authorized to view this order.' });
  } catch (err) {
    return next(err);
  }
});

// Live SSE stream for an order
router.get('/:id/stream', requireUser, async (req, res, next) => {
  try {
    const order = await getCollection('orders').findOne({ _id: req.params.id, user_id: req.user.id });
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return sseService.subscribeOrder(order._id, res);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
