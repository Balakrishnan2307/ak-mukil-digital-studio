const express = require('express');
const { User, Category, Product, Order, Payment, Enquiry, Setting, AuditLog } = require('../models');
const { requireAuth, requireRole, hashPassword } = require('../auth');
const { handleUpload, saveUploadedFile } = require('../upload');
const { logAudit } = require('../db');
const shiprocket = require('../shiprocket');

const router = express.Router();
router.use(requireAuth, requireRole('admin', 'staff'));

const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `item-${Date.now()}`;

router.get('/reports', async (_req, res) => {
  const paidAgg = await Order.aggregate([
    { $match: { payment_status: 'Paid' } },
    { $group: { _id: null, total: { $sum: '$total_amount' } } },
  ]);
  const totalSales = paidAgg[0]?.total || 0;
  const totalOrders = await Order.countDocuments();
  const processingOrders = await Order.countDocuments({ order_status: 'Processing' });
  const newEnquiries = await Enquiry.countDocuments({ status: 'New' });
  const totalCustomers = await User.countDocuments({ role: 'customer' });

  const allStockProds = await Product.find({ stock_status: { $ne: 'Made to Order' } }).lean();
  const lowStockProducts = allStockProds
    .filter((p) => Number(p.stock_qty) <= Number(p.low_stock_threshold))
    .map((p) => ({ id: String(p._id), sku: p.sku, name: p.name, stock_qty: p.stock_qty, low_stock_threshold: p.low_stock_threshold, stock_status: p.stock_status }));

  const topProducts = await Order.aggregate([
    { $unwind: '$items' },
    { $group: { _id: '$items.item_name', qty_sold: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.quantity', '$items.unit_price'] } } } },
    { $sort: { qty_sold: -1 } },
    { $limit: 6 },
    { $project: { _id: 0, item_name: '$_id', qty_sold: 1, revenue: 1 } },
  ]);

  res.json({
    stats: { totalSales, totalOrders, processingOrders, newEnquiries, totalCustomers, lowStockCount: lowStockProducts.length },
    lowStockProducts,
    topProducts,
  });
});

// Clear all orders, payments, enquiries & audit logs (and cancel linked Shiprocket orders)
router.post('/reports/reset', requireRole('admin'), async (req, res) => {
  const ordersWithSr = await Order.find({ shiprocket_order_id: { $nin: ['', null] } }).lean();
  let shiprocketCancelled = 0;
  for (const ord of ordersWithSr) {
    const r = await shiprocket.cancelShipment(ord.shiprocket_order_id);
    if (r?.cancelled) shiprocketCancelled += 1;
  }
  const deletedOrders = await Order.deleteMany({});
  const deletedPayments = await Payment.deleteMany({});
  const deletedEnquiries = await Enquiry.deleteMany({});
  await AuditLog.deleteMany({});
  await logAudit(req.user, 'RESET', 'reports', `Cleared ${deletedOrders.deletedCount} orders, ${deletedPayments.deletedCount} payments, ${deletedEnquiries.deletedCount} enquiries`);
  res.json({
    ok: true,
    deleted_orders: deletedOrders.deletedCount,
    deleted_payments: deletedPayments.deletedCount,
    deleted_enquiries: deletedEnquiries.deletedCount,
    shiprocket_cancelled: shiprocketCancelled,
  });
});

router.post('/upload', handleUpload('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  const file_path = await saveUploadedFile(req.file);
  res.status(201).json({ file_path });
});

router.get('/products', async (_req, res) => {
  const rows = await Product.find().populate('category').sort({ created_at: -1 }).lean();
  res.json(rows.map((p) => ({
    ...p,
    id: String(p._id),
    category_id: p.category ? String(p.category._id) : '',
    category_name: p.category ? p.category.name : '',
  })));
});

router.post('/products', async (req, res) => {
  const b = req.body;
  if (!b.name || !b.category_id) return res.status(400).json({ error: 'Name and category are required.' });
  const stockQty = Number(b.stock_qty ?? 10);
  const threshold = Number(b.low_stock_threshold ?? 5);
  const status = b.stock_status || (stockQty === 0 ? 'Out of Stock' : stockQty <= threshold ? 'Low Stock' : 'In Stock');
  const created = await Product.create({
    category: b.category_id,
    sku: b.sku || `SKU-${Date.now().toString().slice(-5)}`,
    name: String(b.name).trim(),
    slug: `${slugify(b.name)}-${Date.now().toString().slice(-4)}`,
    item_type: b.item_type || 'product',
    short_description: b.short_description || b.description || '',
    description: b.description || '',
    price: Number(b.price || 0),
    stock_qty: stockQty,
    low_stock_threshold: threshold,
    stock_status: status,
    image: b.image || '/images/fancy-store.jpg',
    featured: Boolean(b.featured),
    active: true,
  });
  await logAudit(req.user, 'CREATE', 'product', b.name);
  res.status(201).json({ ...created.toObject(), id: String(created._id) });
});

router.put('/products/:id', async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found.' });
  const b = req.body;
  if (b.name !== undefined) p.name = String(b.name).trim();
  if (b.category_id) p.category = b.category_id;
  if (b.price !== undefined) p.price = Number(b.price);
  if (b.compare_price !== undefined) p.compare_price = b.compare_price === '' || b.compare_price === null ? null : Number(b.compare_price);
  if (b.short_description !== undefined) p.short_description = String(b.short_description);
  if (b.description !== undefined) p.description = String(b.description);
  if (b.turnaround !== undefined) p.turnaround = String(b.turnaround);
  if (b.image !== undefined) p.image = String(b.image);
  if (b.featured !== undefined) p.featured = Boolean(b.featured);
  if (b.active !== undefined) p.active = Boolean(b.active);
  if (b.low_stock_threshold !== undefined) p.low_stock_threshold = Number(b.low_stock_threshold);
  if (b.stock_status !== undefined) p.stock_status = b.stock_status;
  if (b.stock_qty !== undefined) {
    p.stock_qty = Number(b.stock_qty);
    if (b.stock_status === undefined && p.stock_status !== 'Made to Order') {
      p.stock_status = p.stock_qty === 0 ? 'Out of Stock' : p.stock_qty <= p.low_stock_threshold ? 'Low Stock' : 'In Stock';
    }
  }
  await p.save();
  await logAudit(req.user, 'UPDATE', 'product', `${p.name} (₹${p.price}, qty: ${p.stock_qty})`);
  res.json({ ...p.toObject(), id: String(p._id) });
});

router.delete('/products/:id', requireRole('admin'), async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  await logAudit(req.user, 'DELETE', 'product', req.params.id);
  res.json({ ok: true });
});

router.post('/products/bulk-delete', requireRole('admin'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
  if (ids.length === 0) return res.status(400).json({ error: 'Select at least one item.' });
  const r = await Product.deleteMany({ _id: { $in: ids } });
  await logAudit(req.user, 'BULK_DELETE', 'product', `Deleted ${r.deletedCount} products`);
  res.json({ ok: true, deleted: r.deletedCount });
});

router.get('/orders', async (_req, res) => {
  const orders = await Order.find().sort({ created_at: -1 }).lean();
  res.json(orders.map((o) => ({ ...o, id: String(o._id) })));
});

router.patch('/orders/:id', async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  const prevStatus = o.order_status;
  const b = req.body;
  let srSync = null;

  if (b.order_status !== undefined) o.order_status = b.order_status;
  if (b.production_stage !== undefined) o.production_stage = b.production_stage;
  if (b.payment_status !== undefined) o.payment_status = b.payment_status;
  if (b.internal_notes !== undefined) o.internal_notes = String(b.internal_notes);
  if (b.address !== undefined) o.address = String(b.address);
  if (b.customer_name !== undefined) o.customer_name = String(b.customer_name);
  if (b.phone !== undefined) o.phone = String(b.phone);

  // Shiprocket permanently locks CANCELLED orders — if Admin reopens a Cancelled
  // Delivery order back to Processing/On hold, automatically create a FRESH Shiprocket order!
  if (
    prevStatus === 'Cancelled' &&
    b.order_status &&
    ['Processing', 'On hold'].includes(b.order_status) &&
    o.delivery_type === 'Delivery' &&
    String(o.address || '').trim()
  ) {
    try {
      const reCode = `${o.order_code}-R${Date.now().toString().slice(-3)}`;
      const srNew = await shiprocket.createShipment(o, o.items || [], { orderCodeOverride: reCode });
      o.shiprocket_order_id = srNew.shiprocket_order_id;
      o.shiprocket_shipment_id = srNew.shiprocket_shipment_id;
      o.awb_code = srNew.awb_code;
      o.courier_name = srNew.courier_name;
      o.tracking_url = srNew.tracking_url;
      srSync = { recreated: true, ...srNew };
    } catch (err) {
      srSync = { recreated: false, error: err.message };
    }
  } else if (o.shiprocket_order_id) {
    if (b.order_status === 'Cancelled') {
      srSync = await shiprocket.cancelShipment(o.shiprocket_order_id);
    } else if (
      b.payment_status !== undefined ||
      b.internal_notes !== undefined ||
      b.address !== undefined ||
      b.customer_name !== undefined ||
      b.phone !== undefined
    ) {
      srSync = await shiprocket.updateShipment(o, o.items || []);
    }
  }

  await o.save();
  await logAudit(req.user, 'UPDATE', 'order', `${o.order_code} -> ${o.order_status} / ${o.payment_status}${srSync?.recreated ? ' (recreated in Shiprocket)' : ''}`);
  res.json({ ...o.toObject(), id: String(o._id), shiprocket: srSync });
});

// Two-way sync: pull live statuses from Shiprocket for all linked orders
router.post('/orders/sync-shiprocket', async (_req, res) => {
  const linked = await Order.find({ shiprocket_order_id: { $nin: ['', null] } });
  let updated = 0;
  for (const ord of linked) {
    const info = await shiprocket.getOrderStatus(ord.shiprocket_order_id);
    if (!info) continue;
    let changed = false;
    const st = info.shiprocket_status || '';
    if ((st.includes('CANCEL') || st.includes('RTO')) && ord.order_status !== 'Cancelled') {
      ord.order_status = 'Cancelled';
      changed = true;
    } else if (st.includes('DELIVER') && ord.order_status !== 'Completed') {
      ord.order_status = 'Completed';
      changed = true;
    } else if ((st.includes('SHIP') || st.includes('TRANSIT')) && ord.order_status === 'Pending payment') {
      ord.order_status = 'Processing';
      changed = true;
    }
    if (info.awb_code && ord.awb_code !== info.awb_code) {
      ord.awb_code = info.awb_code;
      ord.tracking_url = `https://shiprocket.co/tracking/${info.awb_code}`;
      changed = true;
    }
    if (info.courier_name && ord.courier_name !== info.courier_name) {
      ord.courier_name = info.courier_name;
      changed = true;
    }
    if (changed) {
      await ord.save();
      updated += 1;
    }
  }
  res.json({ ok: true, checked: linked.length, updated });
});

// Bulk delete orders (also cancels linked orders in Shiprocket)
router.post('/orders/bulk-delete', requireRole('admin'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
  if (ids.length === 0) return res.status(400).json({ error: 'Select at least one order.' });
  const found = await Order.find({ _id: { $in: ids } }).lean();
  let srCancelled = 0;
  for (const ord of found) {
    if (ord.shiprocket_order_id) {
      const r = await shiprocket.cancelShipment(ord.shiprocket_order_id);
      if (r?.cancelled) srCancelled += 1;
    }
  }
  await Payment.deleteMany({ order: { $in: ids } });
  const del = await Order.deleteMany({ _id: { $in: ids } });
  await logAudit(req.user, 'BULK_DELETE', 'order', `Deleted ${del.deletedCount} orders (${srCancelled} Shiprocket cancelled)`);
  res.json({ ok: true, deleted: del.deletedCount, shiprocket_cancelled: srCancelled });
});

router.post('/orders/:id/shiprocket', async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.shiprocket_order_id) {
    return res.status(400).json({ error: `Already sent to Shiprocket (${order.awb_code || order.shiprocket_order_id}).` });
  }
  const overrideAddress = String(req.body?.address || '').trim();
  if (overrideAddress) {
    order.address = overrideAddress;
    await order.save();
  }
  if (!String(order.address || '').trim()) {
    return res.status(400).json({ error: 'Please add billing/shipping address first' });
  }
  try {
    const sr = await shiprocket.createShipment(order, order.items || []);
    order.shiprocket_order_id = sr.shiprocket_order_id;
    order.shiprocket_shipment_id = sr.shiprocket_shipment_id;
    order.awb_code = sr.awb_code;
    order.courier_name = sr.courier_name;
    order.tracking_url = sr.tracking_url;
    order.production_stage = 'Ready';
    await order.save();
    await logAudit(req.user, 'SHIP', 'shiprocket', `${order.order_code} -> ${sr.awb_code || sr.shiprocket_order_id} (${sr.mode})`);
    res.json({ ok: true, ...sr, order: { ...order.toObject(), id: String(order._id) } });
  } catch (err) {
    res.status(502).json({ error: err.message || 'Shiprocket failed.' });
  }
});

// Delete Order (also cancels in Shiprocket if linked & removes related payments)
router.delete('/orders/:id', requireRole('admin'), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  let srResult = null;
  if (order.shiprocket_order_id) {
    srResult = await shiprocket.cancelShipment(order.shiprocket_order_id);
  }
  await Payment.deleteMany({ order: order._id });
  await Order.findByIdAndDelete(order._id);
  await logAudit(req.user, 'DELETE', 'order', `${order.order_code}${order.shiprocket_order_id ? ' (+ Shiprocket cancel attempted)' : ''}`);
  res.json({
    ok: true,
    order_code: order.order_code,
    shiprocket: srResult,
  });
});

router.get('/enquiries', async (_req, res) => {
  const rows = await Enquiry.find().sort({ created_at: -1 }).lean();
  res.json(rows.map((e) => ({ ...e, id: String(e._id) })));
});

router.patch('/enquiries/:id', async (req, res) => {
  await Enquiry.findByIdAndUpdate(req.params.id, { status: String(req.body.status || 'Contacted') });
  res.json({ ok: true });
});

router.delete('/enquiries/:id', requireRole('admin'), async (req, res) => {
  await Enquiry.findByIdAndDelete(req.params.id);
  await logAudit(req.user, 'DELETE', 'enquiry', req.params.id);
  res.json({ ok: true });
});

router.post('/enquiries/bulk-delete', requireRole('admin'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
  if (ids.length === 0) return res.status(400).json({ error: 'Select at least one enquiry.' });
  const r = await Enquiry.deleteMany({ _id: { $in: ids } });
  await logAudit(req.user, 'BULK_DELETE', 'enquiry', `Deleted ${r.deletedCount} enquiries`);
  res.json({ ok: true, deleted: r.deletedCount });
});

router.get('/customers', async (_req, res) => {
  const registeredUsers = await User.find({ role: 'customer' }).sort({ created_at: -1 }).lean();
  const regAgg = await Order.aggregate([
    { $match: { user_id: { $ne: null } } },
    { $group: { _id: '$user_id', count: { $sum: 1 }, spent: { $sum: '$total_amount' } } },
  ]);
  const aggMap = Object.fromEntries(regAgg.map((r) => [String(r._id), r]));
  const registered = registeredUsers.map((u) => ({
    id: String(u._id),
    name: u.name, email: u.email, phone: u.phone,
    order_count: aggMap[String(u._id)]?.count || 0,
    total_spent: aggMap[String(u._id)]?.spent || 0,
  }));

  const guests = await Order.aggregate([
    { $match: { user_id: null } },
    { $group: { _id: '$phone', name: { $first: '$customer_name' }, phone: { $first: '$phone' }, order_count: { $sum: 1 }, total_spent: { $sum: '$total_amount' } } },
    { $sort: { total_spent: -1 } },
  ]);
  res.json({ registered, guests });
});

router.get('/payments', async (_req, res) => {
  const rows = await Payment.find().sort({ created_at: -1 }).lean();
  res.json(rows.map((p) => ({ ...p, id: String(p._id) })));
});

router.put('/settings', requireRole('admin'), async (req, res) => {
  for (const [key, value] of Object.entries(req.body || {})) {
    await Setting.updateOne({ key: String(key) }, { $set: { value: String(value ?? '') } }, { upsert: true });
  }
  await logAudit(req.user, 'UPDATE', 'settings', 'Updated shop settings');
  const rows = await Setting.find().lean();
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

router.get('/staff', requireRole('admin'), async (_req, res) => {
  const rows = await User.find({ role: { $in: ['admin', 'staff'] } }).sort({ created_at: 1 }).lean();
  res.json(rows.map((u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role })));
});

router.post('/staff', requireRole('admin'), async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ error: 'All fields required (password 6+ chars).' });
  try {
    const u = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), password_hash: hashPassword(password), role: role === 'admin' ? 'admin' : 'staff' });
    await logAudit(req.user, 'CREATE', 'staff', email);
    res.status(201).json({ id: String(u._id), name: u.name, email: u.email, role: u.role });
  } catch {
    res.status(409).json({ error: 'Email already exists.' });
  }
});

router.get('/logs', requireRole('admin'), async (_req, res) => {
  const rows = await AuditLog.find().sort({ created_at: -1 }).limit(50).lean();
  res.json(rows.map((l) => ({ ...l, id: String(l._id) })));
});

module.exports = router;
