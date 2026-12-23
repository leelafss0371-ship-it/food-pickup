const crypto = require('node:crypto');
const { connectDb, getCollection } = require('./database');
const env = require('../config/env');

async function seedDatabase() {
  await connectDb();
  const now = new Date().toISOString();

  const usersCol = getCollection('users');
  // Seed default admin users from ADMIN_EMAILS
  for (const email of env.adminEmails) {
    const existing = await usersCol.findOne({ email });
    if (!existing) {
      await usersCol.insertOne({
        _id: crypto.randomUUID(),
        role: 'admin',
        email,
        full_name: 'India Mart Manager',
        dietary_prefs: '',
        created_at: now,
        updated_at: now,
      });
    }
  }

  const categoriesCol = getCollection('categories');
  const catCount = await categoriesCol.countDocuments();
  if (catCount > 0) return;

  const categories = [
    { _id: 'cat-chaat', name: 'Street Chaat & Appetizers', slug: 'chaat-appetizers', description: 'Crispy, tangy Indian street food favorites & starters', display_order: 1, is_active: true },
    { _id: 'cat-tandoor', name: 'Halal Tandoor & Kebabs', slug: 'tandoor-kebabs', description: '100% Zabiha Halal meats char-grilled in our clay oven', display_order: 2, is_active: true },
    { _id: 'cat-curries', name: 'Signature Curries & Masala', slug: 'curries-masala', description: 'Slow-simmered authentic curries served with basmati rice', display_order: 3, is_active: true },
    { _id: 'cat-biryani', name: 'Royal Dum Biryani', slug: 'biryani', description: 'Fragrant aged basmati rice layered with saffron & spices', display_order: 4, is_active: true },
    { _id: 'cat-breads', name: 'Fresh Tandoori Breads', slug: 'breads', description: 'Hand-stretched naan & roti baked to order', display_order: 5, is_active: true },
    { _id: 'cat-drinks', name: 'Desserts & Lassi', slug: 'desserts-lassi', description: 'Traditional sweets, mango lassi & masala chai', display_order: 6, is_active: true },
  ];
  await categoriesCol.insertMany(categories);

  const menuItems = [
    {
      _id: 'item-samosa-chaat',
      category_id: 'cat-chaat',
      name: 'Crispy Samosa Chaat',
      description: 'Crushed punjabi samosas topped with spiced chickpeas, yogurt, mint-cilantro & tamarind chutneys, and crunchy sev.',
      price_cents: 899,
      image_url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: true, is_vegan: false, is_gluten_free: false,
      spice_levels: ['Mild', 'Medium', 'Hot'],
      addons: [{ name: 'Extra Tamarind Chutney', price_cents: 75 }, { name: 'Extra Mint Yogurt', price_cents: 100 }],
      prep_time_mins: 10, calories: 420, is_todays_special: true, special_price_cents: 749, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-pani-puri',
      category_id: 'cat-chaat',
      name: 'Mumbai Pani Puri (8 pcs)',
      description: 'Hollow crispy puris filled with spiced potato-chickpea mash, served with chilled spicy mint & sweet tamarind water.',
      price_cents: 799,
      image_url: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: true, is_vegan: true, is_gluten_free: false,
      spice_levels: ['Mild', 'Medium', 'Hot', 'Extra Hot'],
      addons: [{ name: 'Extra Puri Set (4 pcs)', price_cents: 250 }],
      prep_time_mins: 8, calories: 310, is_todays_special: false, special_price_cents: null, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-chicken-tikka-kebab',
      category_id: 'cat-tandoor',
      name: 'Halal Chicken Tikka Platter',
      description: '100% Zabiha Halal boneless chicken marinated 24 hours in Kashmiri chili, ginger-garlic & yogurt, roasted in our clay tandoor.',
      price_cents: 1699,
      image_url: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: false, is_vegan: false, is_gluten_free: true,
      spice_levels: ['Mild', 'Medium', 'Hot'],
      addons: [{ name: 'Garlic Naan Side', price_cents: 349 }, { name: 'Mint Chutney Dip', price_cents: 99 }],
      prep_time_mins: 18, calories: 580, is_todays_special: true, special_price_cents: 1499, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-lamb-seekh',
      category_id: 'cat-tandoor',
      name: 'Charcoal Lamb Seekh Kebab',
      description: 'Hand-minced halal lamb skewers seasoned with fresh cilantro, roasted cumin, and green chilies.',
      price_cents: 1849,
      image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: false, is_vegan: false, is_gluten_free: true,
      spice_levels: ['Medium', 'Hot', 'Extra Hot'],
      addons: [{ name: 'Saffron Basmati Rice', price_cents: 399 }],
      prep_time_mins: 20, calories: 640, is_todays_special: false, special_price_cents: null, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-butter-chicken',
      category_id: 'cat-curries',
      name: 'Old Delhi Butter Chicken',
      description: 'Tender tandoori halal chicken simmered in a velvety tomato-butter fenugreek gravy. Served with steamed basmati rice.',
      price_cents: 1749,
      image_url: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: false, is_vegan: false, is_gluten_free: true,
      spice_levels: ['Mild', 'Medium', 'Hot'],
      addons: [{ name: 'Butter Naan', price_cents: 299 }, { name: 'Extra Basmati Rice', price_cents: 349 }],
      prep_time_mins: 15, calories: 710, is_todays_special: true, special_price_cents: 1549, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-paneer-tikka-masala',
      category_id: 'cat-curries',
      name: 'Paneer Tikka Masala',
      description: 'Char-grilled artisan cottage cheese cubes folded into a rich, spiced tomato-onion masala with bell peppers.',
      price_cents: 1599,
      image_url: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: true, is_vegan: false, is_gluten_free: true,
      spice_levels: ['Mild', 'Medium', 'Hot'],
      addons: [{ name: 'Garlic Naan', price_cents: 349 }],
      prep_time_mins: 15, calories: 620, is_todays_special: false, special_price_cents: null, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-hyderabadi-biryani',
      category_id: 'cat-biryani',
      name: 'Hyderabadi Halal Goat Dum Biryani',
      description: 'Slow-cooked bone-in halal goat layered with aged basmati rice, caramelized onions, mint, and saffron. Served with raita.',
      price_cents: 1999,
      image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: false, is_vegan: false, is_gluten_free: true,
      spice_levels: ['Medium', 'Hot', 'Extra Hot'],
      addons: [{ name: 'Extra Mirchi Ka Salan', price_cents: 199 }, { name: 'Extra Cucumber Raita', price_cents: 149 }],
      prep_time_mins: 20, calories: 820, is_todays_special: true, special_price_cents: 1799, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-garlic-naan',
      category_id: 'cat-breads',
      name: 'Roasted Garlic & Cilantro Naan',
      description: 'Pillow-soft clay-oven naan brushed with clarified butter, roasted garlic, and fresh cilantro.',
      price_cents: 399,
      image_url: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: true, is_vegan: false, is_gluten_free: false,
      spice_levels: ['Mild'],
      addons: [{ name: 'Chili Garlic Upgrade', price_cents: 75 }],
      prep_time_mins: 8, calories: 290, is_todays_special: false, special_price_cents: null, is_available: true,
      created_at: now, updated_at: now,
    },
    {
      _id: 'item-mango-lassi',
      category_id: 'cat-drinks',
      name: 'Alphonso Mango Lassi',
      description: 'Creamy chilled yogurt smoothie blended with sweet Alphonso mango pulp and a hint of green cardamom.',
      price_cents: 549,
      image_url: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=900&q=80',
      is_halal: true, is_vegetarian: true, is_vegan: false, is_gluten_free: true,
      spice_levels: ['Mild'],
      addons: [],
      prep_time_mins: 5, calories: 260, is_todays_special: false, special_price_cents: null, is_available: true,
      created_at: now, updated_at: now,
    },
  ];
  await getCollection('menu_items').insertMany(menuItems);

  const banners = [
    {
      _id: 'banner-1',
      title: 'Authentic Halal Indian Kitchen & Street Chaat',
      subtitle: 'Freshly prepared for fast USA curbside & counter pickup. Order ahead and skip the wait!',
      badge_text: 'FESTIVAL FEAST • 15% OFF WITH CODE DIWALI15',
      media_type: 'image',
      media_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1600&q=80',
      cta_label: 'Explore Full Menu',
      cta_link: '#menu',
      display_order: 1,
      is_active: true,
      created_at: now,
    },
    {
      _id: 'banner-2',
      title: 'Clay Oven Tandoor & Royal Dum Biryani',
      subtitle: '100% Zabiha Halal meats marinated in house-ground spices and slow-cooked to perfection.',
      badge_text: 'TODAY’S SPECIALS LIVE',
      media_type: 'image',
      media_url: '/images/pickup-hero.jpg',
      cta_label: 'View Specials',
      cta_link: '#specials',
      display_order: 2,
      is_active: true,
      created_at: now,
    },
  ];
  await getCollection('hero_banners').insertMany(banners);

  const offers = [
    {
      _id: 'offer-diwali',
      title: 'Festival Feast — 15% Off Pickup Orders',
      description: 'Celebrate with family! Enjoy 15% off on orders $30 or more.',
      promo_code: 'DIWALI15',
      discount_type: 'percent',
      discount_value: 15,
      min_order_cents: 3000,
      starts_at: null,
      ends_at: null,
      is_active: true,
      created_at: now,
    },
    {
      _id: 'offer-welcome',
      title: 'First Pickup Welcome — $5 Off',
      description: 'Get $5 off your pickup order of $25+ at India Mart USA.',
      promo_code: 'INDIA5',
      discount_type: 'fixed',
      discount_value: 500,
      min_order_cents: 2500,
      starts_at: null,
      ends_at: null,
      is_active: true,
      created_at: now,
    },
  ];
  await getCollection('festival_offers').insertMany(offers);

  console.log('[DB] Seeded India Mart USA categories, menu items, hero banners, and festival offers in MongoDB.');
}

module.exports = { seedDatabase };
