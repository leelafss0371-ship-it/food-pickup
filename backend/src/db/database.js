const { MongoClient } = require('mongodb');
const env = require('../config/env');

let client = null;
let db = null;
let connectPromise = null;

async function ensureIndexes(database) {
  await Promise.all([
    database.collection('users').createIndex(
      { email: 1 },
      { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
    ),
    database.collection('users').createIndex(
      { phone: 1 },
      { unique: true, partialFilterExpression: { phone: { $type: 'string' } } }
    ),
    database.collection('users').createIndex(
      { firebase_uid: 1 },
      { unique: true, partialFilterExpression: { firebase_uid: { $type: 'string' } } }
    ),
    database.collection('addresses').createIndex({ user_id: 1, is_default: -1, created_at: -1 }),
    database.collection('otp_codes').createIndex({ target: 1, purpose: 1, created_at: -1 }),
    database.collection('refresh_tokens').createIndex({ token_hash: 1 }, { unique: true }),
    database.collection('refresh_tokens').createIndex({ user_id: 1 }),
    database.collection('categories').createIndex({ slug: 1 }, { unique: true }),
    database.collection('categories').createIndex({ is_active: 1, display_order: 1, name: 1 }),
    database.collection('menu_items').createIndex({ category_id: 1, is_available: 1 }),
    database.collection('hero_banners').createIndex({ is_active: 1, display_order: 1, created_at: -1 }),
    database.collection('festival_offers').createIndex({ promo_code: 1 }, { unique: true }),
    database.collection('orders').createIndex({ user_id: 1, created_at: -1 }),
    database.collection('orders').createIndex({ order_date: 1 }),
    database.collection('orders').createIndex({ status: 1, created_at: -1 }),
    database.collection('notifications').createIndex({ user_id: 1, created_at: -1 }),
  ]);
}

async function connectDb() {
  if (db) return db;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    const uri = process.env.MONGODB_URI || env.mongodbUri;
    const dbName = process.env.MONGODB_DB_NAME || env.mongodbDbName;

    client = new MongoClient(uri);
    await client.connect();
    db = client.db(dbName);
    await ensureIndexes(db);
    return db;
  })();

  try {
    return await connectPromise;
  } catch (err) {
    connectPromise = null;
    throw err;
  }
}

function getDb() {
  if (!db) {
    throw new Error('MongoDB is not connected. Call connectDb() before querying.');
  }
  return db;
}

function getCollection(name) {
  return getDb().collection(name);
}

async function closeDb() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    connectPromise = null;
  }
}

module.exports = {
  connectDb,
  getDb,
  getCollection,
  closeDb,
};
