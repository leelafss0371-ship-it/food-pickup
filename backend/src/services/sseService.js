// Lightweight in-memory Server-Sent Events (SSE) hub for real-time order tracking & notifications
const orderStreams = new Map(); // orderId -> Set<res>
const userStreams = new Map();  // userId -> Set<res>
const adminStreams = new Set(); // Set<res>

function setupSseHeaders(res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
}

function sendEvent(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function subscribeOrder(orderId, res) {
  setupSseHeaders(res);
  if (!orderStreams.has(orderId)) orderStreams.set(orderId, new Set());
  orderStreams.get(orderId).add(res);
  sendEvent(res, 'connected', { orderId });

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);
  res.on('close', () => {
    clearInterval(heartbeat);
    orderStreams.get(orderId)?.delete(res);
    if (orderStreams.get(orderId)?.size === 0) orderStreams.delete(orderId);
  });
}

function subscribeUser(userId, res) {
  setupSseHeaders(res);
  if (!userStreams.has(userId)) userStreams.set(userId, new Set());
  userStreams.get(userId).add(res);
  sendEvent(res, 'connected', { userId });

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);
  res.on('close', () => {
    clearInterval(heartbeat);
    userStreams.get(userId)?.delete(res);
    if (userStreams.get(userId)?.size === 0) userStreams.delete(userId);
  });
}

function subscribeAdmin(res) {
  setupSseHeaders(res);
  adminStreams.add(res);
  sendEvent(res, 'connected', { role: 'admin' });

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);
  res.on('close', () => {
    clearInterval(heartbeat);
    adminStreams.delete(res);
  });
}

function emitOrderUpdate(order) {
  const orderId = order._id || order.id;
  const payload = {
    orderId,
    tokenNumber: order.token_number,
    status: order.status,
    prepTimeMins: order.prep_time_mins,
    estimatedReadyAt: order.estimated_ready_at,
    updatedAt: order.updated_at,
  };

  for (const res of orderStreams.get(orderId) || []) {
    sendEvent(res, 'order_updated', payload);
  }
  for (const res of userStreams.get(order.user_id) || []) {
    sendEvent(res, 'order_updated', payload);
  }
  for (const res of adminStreams) {
    sendEvent(res, 'order_updated', payload);
  }
}

function emitUserNotification(userId, notification) {
  for (const res of userStreams.get(userId) || []) {
    sendEvent(res, 'notification', notification);
  }
}

function emitNewOrderToAdmin(order) {
  for (const res of adminStreams) {
    sendEvent(res, 'new_order', order);
  }
}

module.exports = {
  subscribeOrder,
  subscribeUser,
  subscribeAdmin,
  emitOrderUpdate,
  emitUserNotification,
  emitNewOrderToAdmin,
};
