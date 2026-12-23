const crypto = require('node:crypto');
const express = require('express');
const { getCollection } = require('../db/database');
const env = require('../config/env');
const { requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

function formatCategory(c) {
  return {
    id: c._id,
    name: c.name,
    slug: c.slug,
    description: c.description || '',
    display_order: c.display_order,
    is_active: Boolean(c.is_active),
  };
}

function formatItem(row, categoryName) {
  return {
    id: row._id,
    categoryId: row.category_id,
    categoryName: categoryName || row.category_name || undefined,
    name: row.name,
    description: row.description,
    priceCents: row.price_cents,
    imageUrl: row.image_url,
    isHalal: Boolean(row.is_halal),
    isVegetarian: Boolean(row.is_vegetarian),
    isVegan: Boolean(row.is_vegan),
    isGlutenFree: Boolean(row.is_gluten_free),
    spiceLevels: Array.isArray(row.spice_levels) ? row.spice_levels : ['Mild', 'Medium', 'Hot'],
    addons: Array.isArray(row.addons) ? row.addons : [],
    prepTimeMins: row.prep_time_mins,
    calories: row.calories ?? null,
    isTodaysSpecial: Boolean(row.is_todays_special),
    specialPriceCents: row.special_price_cents ?? null,
    isAvailable: Boolean(row.is_available),
  };
}

// Public menu + store config
router.get('/', async (_req, res, next) => {
  try {
    const categoriesDocs = await getCollection('categories')
      .find({ is_active: true })
      .sort({ display_order: 1, name: 1 })
      .toArray();

    const categoryMap = new Map(categoriesDocs.map((c) => [c._id, c]));
    const activeCatIds = categoriesDocs.map((c) => c._id);

    const itemsRaw = await getCollection('menu_items')
      .find({ is_available: true, category_id: { $in: activeCatIds } })
      .toArray();

    itemsRaw.sort((a, b) => {
      const catA = categoryMap.get(a.category_id)?.display_order ?? 999;
      const catB = categoryMap.get(b.category_id)?.display_order ?? 999;
      if (catA !== catB) return catA - catB;
      if (Boolean(b.is_todays_special) !== Boolean(a.is_todays_special)) {
        return Number(Boolean(b.is_todays_special)) - Number(Boolean(a.is_todays_special));
      }
      return String(a.name).localeCompare(String(b.name));
    });

    const categories = categoriesDocs.map((c) => ({
      id: c._id,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      display_order: c.display_order,
    }));

    const items = itemsRaw.map((row) => formatItem(row, categoryMap.get(row.category_id)?.name));
    const todaysSpecials = items.filter((i) => i.isTodaysSpecial);

    return res.json({
      store: {
        name: env.store.name,
        address: env.store.address,
        phone: env.store.phone,
        taxRate: env.store.taxRate,
        currency: env.store.currency,
        pickupOnly: true,
      },
      categories,
      items,
      todaysSpecials,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin full catalog
router.get('/admin', requireAdmin, async (_req, res, next) => {
  try {
    const categoriesDocs = await getCollection('categories')
      .find({})
      .sort({ display_order: 1, name: 1 })
      .toArray();

    const categoryMap = new Map(categoriesDocs.map((c) => [c._id, c]));
    const itemsRaw = await getCollection('menu_items').find({}).toArray();

    itemsRaw.sort((a, b) => {
      const catA = categoryMap.get(a.category_id)?.display_order ?? 999;
      const catB = categoryMap.get(b.category_id)?.display_order ?? 999;
      if (catA !== catB) return catA - catB;
      return String(a.name).localeCompare(String(b.name));
    });

    return res.json({
      categories: categoriesDocs.map(formatCategory),
      items: itemsRaw.map((row) => formatItem(row, categoryMap.get(row.category_id)?.name)),
    });
  } catch (err) {
    return next(err);
  }
});

// Upload image or video for menu/banners
router.post('/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }
  return res.json({
    url: `/uploads/${req.file.filename}`,
    mimetype: req.file.mimetype,
    size: req.file.size,
  });
});

// Categories CRUD
router.post('/categories', requireAdmin, async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    const slug = String(req.body?.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const id = `cat-${crypto.randomBytes(4).toString('hex')}`;

    const doc = {
      _id: id,
      name,
      slug: `${slug}-${crypto.randomBytes(2).toString('hex')}`,
      description: String(req.body?.description || ''),
      display_order: Number(req.body?.displayOrder || 10),
      is_active: req.body?.isActive === false ? false : true,
    };

    await getCollection('categories').insertOne(doc);
    return res.status(201).json({ category: formatCategory(doc) });
  } catch (err) {
    return next(err);
  }
});

router.patch('/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    const col = getCollection('categories');
    const existing = await col.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).json({ error: 'Category not found.' });

    const updates = {
      name: req.body?.name ?? existing.name,
      description: req.body?.description ?? existing.description,
      display_order: req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : existing.display_order,
      is_active: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : existing.is_active,
    };

    await col.updateOne({ _id: existing._id }, { $set: updates });
    const updated = await col.findOne({ _id: existing._id });
    return res.json({ category: formatCategory(updated) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    await getCollection('categories').deleteOne({ _id: req.params.id });
    await getCollection('menu_items').deleteMany({ category_id: req.params.id });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// Menu Items CRUD
router.post('/items', requireAdmin, async (req, res, next) => {
  try {
    const { categoryId, name, priceCents } = req.body || {};
    if (!categoryId || !name || priceCents === undefined) {
      return res.status(400).json({ error: 'categoryId, name, and priceCents are required.' });
    }

    const id = `item-${crypto.randomBytes(5).toString('hex')}`;
    const now = new Date().toISOString();

    const doc = {
      _id: id,
      category_id: categoryId,
      name: String(name).trim(),
      description: String(req.body.description || ''),
      price_cents: Math.round(Number(priceCents)),
      image_url: String(req.body.imageUrl || ''),
      is_halal: req.body.isHalal === false ? false : true,
      is_vegetarian: Boolean(req.body.isVegetarian),
      is_vegan: Boolean(req.body.isVegan),
      is_gluten_free: Boolean(req.body.isGlutenFree),
      spice_levels: Array.isArray(req.body.spiceLevels) ? req.body.spiceLevels : ['Mild', 'Medium', 'Hot'],
      addons: Array.isArray(req.body.addons) ? req.body.addons : [],
      prep_time_mins: Number(req.body.prepTimeMins || 15),
      calories: req.body.calories ? Number(req.body.calories) : null,
      is_todays_special: Boolean(req.body.isTodaysSpecial),
      special_price_cents: req.body.specialPriceCents ? Math.round(Number(req.body.specialPriceCents)) : null,
      is_available: req.body.isAvailable === false ? false : true,
      created_at: now,
      updated_at: now,
    };

    await getCollection('menu_items').insertOne(doc);
    const cat = await getCollection('categories').findOne({ _id: categoryId });
    return res.status(201).json({ item: formatItem(doc, cat?.name) });
  } catch (err) {
    return next(err);
  }
});

router.patch('/items/:id', requireAdmin, async (req, res, next) => {
  try {
    const col = getCollection('menu_items');
    const existing = await col.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).json({ error: 'Menu item not found.' });

    const b = req.body || {};
    const now = new Date().toISOString();

    const updates = {
      category_id: b.categoryId ?? existing.category_id,
      name: b.name !== undefined ? String(b.name).trim() : existing.name,
      description: b.description !== undefined ? String(b.description) : existing.description,
      price_cents: b.priceCents !== undefined ? Math.round(Number(b.priceCents)) : existing.price_cents,
      image_url: b.imageUrl !== undefined ? String(b.imageUrl) : existing.image_url,
      is_halal: b.isHalal !== undefined ? Boolean(b.isHalal) : existing.is_halal,
      is_vegetarian: b.isVegetarian !== undefined ? Boolean(b.isVegetarian) : existing.is_vegetarian,
      is_vegan: b.isVegan !== undefined ? Boolean(b.isVegan) : existing.is_vegan,
      is_gluten_free: b.isGlutenFree !== undefined ? Boolean(b.isGlutenFree) : existing.is_gluten_free,
      spice_levels: b.spiceLevels !== undefined ? b.spiceLevels : existing.spice_levels,
      addons: b.addons !== undefined ? b.addons : existing.addons,
      prep_time_mins: b.prepTimeMins !== undefined ? Number(b.prepTimeMins) : existing.prep_time_mins,
      calories: b.calories !== undefined ? (b.calories ? Number(b.calories) : null) : existing.calories,
      is_todays_special: b.isTodaysSpecial !== undefined ? Boolean(b.isTodaysSpecial) : existing.is_todays_special,
      special_price_cents: b.specialPriceCents !== undefined ? (b.specialPriceCents ? Math.round(Number(b.specialPriceCents)) : null) : existing.special_price_cents,
      is_available: b.isAvailable !== undefined ? Boolean(b.isAvailable) : existing.is_available,
      updated_at: now,
    };

    await col.updateOne({ _id: existing._id }, { $set: updates });
    const updated = await col.findOne({ _id: existing._id });
    const cat = await getCollection('categories').findOne({ _id: updated.category_id });
    return res.json({ item: formatItem(updated, cat?.name) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/items/:id', requireAdmin, async (req, res, next) => {
  try {
    await getCollection('menu_items').deleteOne({ _id: req.params.id });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
