const crypto = require('node:crypto');
const express = require('express');
const { getCollection } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

function formatBanner(b) {
  return {
    id: b._id,
    title: b.title,
    subtitle: b.subtitle,
    badgeText: b.badge_text,
    mediaType: b.media_type,
    mediaUrl: b.media_url,
    ctaLabel: b.cta_label,
    ctaLink: b.cta_link,
    displayOrder: b.display_order,
    isActive: Boolean(b.is_active),
  };
}

function formatOffer(o) {
  return {
    id: o._id,
    title: o.title,
    description: o.description,
    promoCode: o.promo_code,
    discountType: o.discount_type,
    discountValue: o.discount_value,
    minOrderCents: o.min_order_cents,
    startsAt: o.starts_at,
    endsAt: o.ends_at,
    isActive: Boolean(o.is_active),
  };
}

// Public active hero banners & festival offers
router.get('/', async (_req, res, next) => {
  try {
    const [bannerDocs, offerDocs] = await Promise.all([
      getCollection('hero_banners')
        .find({ is_active: true })
        .sort({ display_order: 1, created_at: -1 })
        .toArray(),
      getCollection('festival_offers')
        .find({ is_active: true })
        .sort({ created_at: -1 })
        .toArray(),
    ]);

    return res.json({
      banners: bannerDocs.map(formatBanner),
      offers: offerDocs.map(formatOffer),
    });
  } catch (err) {
    return next(err);
  }
});

// Admin list all
router.get('/admin', requireAdmin, async (_req, res, next) => {
  try {
    const [bannerDocs, offerDocs] = await Promise.all([
      getCollection('hero_banners')
        .find({})
        .sort({ display_order: 1, created_at: -1 })
        .toArray(),
      getCollection('festival_offers')
        .find({})
        .sort({ created_at: -1 })
        .toArray(),
    ]);

    return res.json({
      banners: bannerDocs.map(formatBanner),
      offers: offerDocs.map(formatOffer),
    });
  } catch (err) {
    return next(err);
  }
});

// Hero Banner CRUD
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { title, mediaUrl, mediaType } = req.body || {};
    if (!title || !mediaUrl) {
      return res.status(400).json({ error: 'title and mediaUrl are required.' });
    }
    const id = `banner-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    await getCollection('hero_banners').insertOne({
      _id: id,
      title: String(title).trim(),
      subtitle: String(req.body.subtitle || ''),
      badge_text: String(req.body.badgeText || ''),
      media_type: mediaType === 'video' ? 'video' : 'image',
      media_url: String(mediaUrl).trim(),
      cta_label: String(req.body.ctaLabel || 'Order Now'),
      cta_link: String(req.body.ctaLink || '#menu'),
      display_order: Number(req.body.displayOrder || 1),
      is_active: req.body.isActive === false ? false : true,
      created_at: now,
    });

    return res.status(201).json({ id });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const col = getCollection('hero_banners');
    const existing = await col.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).json({ error: 'Banner not found.' });
    const b = req.body || {};

    await col.updateOne(
      { _id: existing._id },
      {
        $set: {
          title: b.title ?? existing.title,
          subtitle: b.subtitle ?? existing.subtitle,
          badge_text: b.badgeText ?? existing.badge_text,
          media_type: b.mediaType ? (b.mediaType === 'video' ? 'video' : 'image') : existing.media_type,
          media_url: b.mediaUrl ?? existing.media_url,
          cta_label: b.ctaLabel ?? existing.cta_label,
          cta_link: b.ctaLink ?? existing.cta_link,
          display_order: b.displayOrder !== undefined ? Number(b.displayOrder) : existing.display_order,
          is_active: b.isActive !== undefined ? Boolean(b.isActive) : existing.is_active,
        },
      }
    );

    return res.json({ updated: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    await getCollection('hero_banners').deleteOne({ _id: req.params.id });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// Festival Offers CRUD
router.post('/offers', requireAdmin, async (req, res, next) => {
  try {
    const { title, promoCode, discountType, discountValue } = req.body || {};
    if (!title || !promoCode || !discountType || discountValue === undefined) {
      return res.status(400).json({ error: 'title, promoCode, discountType, and discountValue are required.' });
    }
    const id = `offer-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    await getCollection('festival_offers').insertOne({
      _id: id,
      title: String(title).trim(),
      description: String(req.body.description || ''),
      promo_code: String(promoCode).trim().toUpperCase(),
      discount_type: discountType === 'fixed' ? 'fixed' : 'percent',
      discount_value: Number(discountValue),
      min_order_cents: Number(req.body.minOrderCents || 0),
      starts_at: req.body.startsAt || null,
      ends_at: req.body.endsAt || null,
      is_active: req.body.isActive === false ? false : true,
      created_at: now,
    });

    return res.status(201).json({ id });
  } catch (err) {
    return next(err);
  }
});

router.patch('/offers/:id', requireAdmin, async (req, res, next) => {
  try {
    const col = getCollection('festival_offers');
    const existing = await col.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).json({ error: 'Offer not found.' });
    const o = req.body || {};

    await col.updateOne(
      { _id: existing._id },
      {
        $set: {
          title: o.title ?? existing.title,
          description: o.description ?? existing.description,
          promo_code: o.promoCode ? String(o.promoCode).trim().toUpperCase() : existing.promo_code,
          discount_type: o.discountType ? (o.discountType === 'fixed' ? 'fixed' : 'percent') : existing.discount_type,
          discount_value: o.discountValue !== undefined ? Number(o.discountValue) : existing.discount_value,
          min_order_cents: o.minOrderCents !== undefined ? Number(o.minOrderCents) : existing.min_order_cents,
          is_active: o.isActive !== undefined ? Boolean(o.isActive) : existing.is_active,
        },
      }
    );

    return res.json({ updated: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/offers/:id', requireAdmin, async (req, res, next) => {
  try {
    await getCollection('festival_offers').deleteOne({ _id: req.params.id });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

router.post('/offers/validate', async (req, res, next) => {
  try {
    const code = String(req.body?.promoCode || '').trim().toUpperCase();
    const subtotalCents = Number(req.body?.subtotalCents || 0);
    if (!code) return res.status(400).json({ error: 'Promo code is required.' });

    const offer = await getCollection('festival_offers').findOne({ promo_code: code, is_active: true });
    if (!offer) return res.status(404).json({ error: 'Invalid or expired promo code.' });

    if (subtotalCents < offer.min_order_cents) {
      return res.status(400).json({
        error: `Minimum order of $${(offer.min_order_cents / 100).toFixed(2)} required for ${offer.promo_code}.`,
      });
    }

    const discountCents =
      offer.discount_type === 'percent'
        ? Math.round((subtotalCents * offer.discount_value) / 100)
        : Math.min(offer.discount_value, subtotalCents);

    return res.json({
      valid: true,
      promoCode: offer.promo_code,
      title: offer.title,
      discountCents,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
