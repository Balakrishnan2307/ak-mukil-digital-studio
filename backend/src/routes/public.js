const express = require('express');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { Category, Product, Coupon, Order, Payment, Enquiry, Review, Setting } = require('../models');
const { handleUpload, saveUploadedFile } = require('../upload');
const { optionalAuth } = require('../auth');
const { getConnectionMode, logAudit } = require('../db');
const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = require('../config');
const shiprocket = require('../shiprocket');
const { sendPaymentReceiptEmail } = require('../mailer');

async function tryAutoShiprocket(order) {
  try {
    const settings = await getSettingsObj();
    if (String(settings.auto_shiprocket || 'true') !== 'true') return { skipped: true, reason: 'disabled' };
    if (order.delivery_type !== 'Delivery') return { skipped: true, reason: 'not_delivery' };
    if (order.shiprocket_order_id) return { skipped: true, reason: 'already_shipped' };
    if (!String(order.address || '').trim()) return { skipped: true, reason: 'no_address' };

    const sr = await shiprocket.createShipment(order, order.items || []);
    order.shiprocket_order_id = sr.shiprocket_order_id;
    order.shiprocket_shipment_id = sr.shiprocket_shipment_id;
    order.awb_code = sr.awb_code;
    order.courier_name = sr.courier_name;
    order.tracking_url = sr.tracking_url;
    order.production_stage = 'Ready';
    await order.save();
    await logAudit(null, 'AUTO_SHIP', 'shiprocket', `${order.order_code} -> ${sr.awb_code || sr.shiprocket_order_id} (${sr.mode})`);
    return { shipped: true, ...sr };
  } catch (err) {
    console.warn('[Auto-Shiprocket skipped]', err.message);
    return { shipped: false, error: err.message };
  }
}

async function trySendPaymentReceipt(order, paymentId = '') {
  try {
    return await sendPaymentReceiptEmail({ order, paymentId });
  } catch (err) {
    console.warn('[Payment Receipt Email failed]', err.message);
    return { sent: false, error: err.message };
  }
}

const router = express.Router();

const makeCode = (prefix) =>
  `${prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

async function getSettingsObj() {
  const rows = await Setting.find().lean();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

function serializeProduct(p) {
  const cat = p.category && typeof p.category === 'object' ? p.category : null;
  return {
    id: String(p._id),
    category_id: cat ? String(cat._id) : String(p.category || ''),
    category_name: cat ? cat.name : '',
    category_slug: cat ? cat.slug : '',
    details_prompt: cat ? cat.details_prompt : '',
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    item_type: p.item_type,
    short_description: p.short_description,
    description: p.description,
    price: p.price,
    compare_price: p.compare_price,
    stock_qty: p.stock_qty,
    low_stock_threshold: p.low_stock_threshold,
    stock_status: p.stock_status,
    options: p.options || [],
    custom_fields: p.custom_fields || [],
    turnaround: p.turnaround,
    image: p.image,
    featured: p.featured,
    active: p.active,
  };
}

async function computeCoupon(code, subtotal) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return { coupon: null, discount: 0 };
  const coupon = await Coupon.findOne({ code: clean, active: true }).lean();
  if (!coupon) return { coupon: null, discount: 0, error: 'Invalid or expired coupon code.' };
  if (subtotal < Number(coupon.min_order)) {
    return { coupon: null, discount: 0, error: `Minimum order â‚¹${coupon.min_order} required for ${coupon.code}.` };
  }
  const discount = coupon.discount_type === 'percent'
    ? Math.round((subtotal * Number(coupon.discount_value)) / 100)
    : Math.min(subtotal, Number(coupon.discount_value));
  return { coupon, discount };
}

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    database: 'mongodb',
    db_mode: getConnectionMode(),
    razorpay_configured: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
    shiprocket_configured: shiprocket.isConfigured(),
  });
});

router.get('/settings', async (_req, res) => res.json(await getSettingsObj()));

router.get('/categories', async (_req, res) => {
  const rows = await Category.find({ active: true }).sort({ display_order: 1 }).lean();
  res.json(rows.map((c) => ({ ...c, id: String(c._id) })));
});

router.get('/products', async (req, res) => {
  const { category, search, sort, featured } = req.query;
  const filter = { active: true };
  if (category && category !== 'all') {
    const cat = await Category.findOne({ slug: String(category) }).lean();
    if (!cat) return res.json([]);
    filter.category = cat._id;
  }
  if (featured === '1' || featured === 'true') filter.featured = true;
  if (search) {
    const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { short_description: rx }];
  }
  let sortObj = { featured: -1, created_at: 1 };
  if (sort === 'price_asc') sortObj = { price: 1 };
  else if (sort === 'price_desc') sortObj = { price: -1 };
  else if (sort === 'name') sortObj = { name: 1 };

  const rows = await Product.find(filter).populate('category').sort(sortObj).lean();
  res.json(rows.map(serializeProduct));
});

router.get('/products/:slug', async (req, res) => {
  const row = await Product.findOne({ slug: req.params.slug, active: true }).populate('category').lean();
  if (!row) return res.status(404).json({ error: 'Product not found.' });
  res.json(serializeProduct(row));
});

router.get('/reviews', async (_req, res) => {
  const rows = await Review.find({ active: true }).sort({ _id: -1 }).lean();
  res.json(rows.map((r) => ({ ...r, id: String(r._id) })));
});

router.post('/uploads', handleUpload('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file selected.' });
  const file_path = await saveUploadedFile(req.file);
  res.status(201).json({ file_path, original_name: req.file.originalname });
});

router.post('/coupons/validate', async (req, res) => {
  const result = await computeCoupon(req.body.code, Number(req.body.subtotal || 0));
  if (result.error) return res.status(400).json({ error: result.error });
  if (!result.coupon) return res.status(400).json({ error: 'Enter a coupon code.' });
  res.json({ code: result.coupon.code, discount: result.discount });
});

// Live Shiprocket Courier Rate Check by customer pincode
router.post('/shipping/rate', async (req, res) => {
  const pincode = String(req.body.pincode || '').replace(/\D/g, '').slice(0, 6);
  if (pincode.length !== 6) {
    return res.status(400).json({ error: 'Please enter a valid 6-digit pincode.' });
  }
  const itemCount = Math.max(1, Math.floor(Number(req.body.item_count || 1)));
  const weightKg = Math.max(0.5, Math.min(10, Number((itemCount * 0.5).toFixed(2))));
  const cod = Boolean(req.body.cod);
  try {
    const data = await shiprocket.getCourierRates({ deliveryPincode: pincode, weightKg, cod });
    res.json({ ok: true, ...data });
  } catch (err) {
    res.status(502).json({ error: err.message || 'Unable to fetch shipping rate.' });
  }
});

router.post('/enquiries', handleUpload('attachment'), async (req, res) => {
  if (req.body.website_url) return res.json({ ok: true, enquiry_code: 'IGNORED' });
  const customer_name = String(req.body.customer_name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const message = String(req.body.message || '').trim();
  if (!customer_name || !phone || !message) {
    return res.status(400).json({ error: 'Name, phone, and message are required.' });
  }
  const enquiry_code = makeCode('ENQ');
  const attachment_path = req.file ? await saveUploadedFile(req.file) : '';
  await Enquiry.create({
    enquiry_code, customer_name, phone,
    email: String(req.body.email || ''),
    category: String(req.body.category || 'General'),
    event_date: String(req.body.event_date || ''),
    preferred_time: String(req.body.preferred_time || ''),
    venue: String(req.body.venue || ''),
    message, attachment_path,
  });
  res.status(201).json({ ok: true, enquiry_code, attachment_path });
});

router.post('/orders', optionalAuth, async (req, res) => {
  const customer_name = String(req.body.customer_name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const email = String(req.body.email || '').trim();
  const allowedDelivery = ['Delivery', 'Local Pickup', 'Service at Venue'];
  const delivery_type = allowedDelivery.includes(req.body.delivery_type) ? req.body.delivery_type : 'Local Pickup';
  const address = String(req.body.address || '').trim();
  const customer_notes = String(req.body.notes || '').trim();
  const payment_method = req.body.payment_method === 'cod' ? 'cod' : 'razorpay';
  const items = Array.isArray(req.body.items) ? req.body.items : [];

  if (!customer_name || !phone) return res.status(400).json({ error: 'Name and phone number are required.' });
  if (delivery_type === 'Delivery' && !address) return res.status(400).json({ error: 'Delivery address is required.' });
  if (items.length === 0) return res.status(400).json({ error: 'Your cart is empty.' });

  let subtotal = 0;
  const verifiedItems = [];
  for (const item of items) {
    const pid = String(item.product_id || '');
    const qty = Math.floor(Number(item.quantity));
    if (!mongoose.Types.ObjectId.isValid(pid) || qty < 1 || qty > 99) {
      return res.status(400).json({ error: 'Invalid cart item.' });
    }
    const prod = await Product.findOne({ _id: pid, active: true });
    if (!prod) return res.status(400).json({ error: 'One of the products is unavailable.' });
    if (prod.stock_status === 'Out of Stock') return res.status(400).json({ error: `${prod.name} is out of stock.` });
    subtotal += Number(prod.price) * qty;
    verifiedItems.push({
      product_id: prod._id,
      item_name: prod.name,
      quantity: qty,
      unit_price: Number(prod.price),
      customisation: item.customisation || {},
      attachment_path: String(item.attachment_path || ''),
      track_stock: prod.stock_status !== 'Made to Order',
    });
  }

  const couponRes = await computeCoupon(req.body.coupon_code, subtotal);
  const discount = couponRes.coupon ? couponRes.discount : 0;
  const settings = await getSettingsObj();
  const freeAbove = Number(settings.free_delivery_above || 999);
  let delivery_charge = 0;
  let selectedCourierName = '';
  let estimatedDelivery = String(req.body.estimated_delivery || '').trim();
  if (delivery_type === 'Local Pickup') {
    estimatedDelivery = estimatedDelivery || 'Ready in 1â€“2 working days (Store Pickup)';
  } else if (delivery_type === 'Delivery' && subtotal < freeAbove) {
    delivery_charge = Number(settings.delivery_charge || 60);
    const pinMatch = String(req.body.pincode || address || '').match(/\b\d{6}\b/);
    if (pinMatch && shiprocket.isConfigured()) {
      try {
        const totalQty = verifiedItems.reduce((s, i) => s + Number(i.quantity || 1), 0);
        const weightKg = Math.max(0.5, Math.min(10, Number((totalQty * 0.5).toFixed(2))));
        const rateInfo = await shiprocket.getCourierRates({
          deliveryPincode: pinMatch[0],
          weightKg,
          cod: payment_method === 'cod',
        });
        if (rateInfo.serviceable && rateInfo.couriers?.length > 0) {
          const requestedCourierId = Number(req.body.courier_company_id || 0);
          const chosen = requestedCourierId
            ? rateInfo.couriers.find((c) => Number(c.courier_company_id) === requestedCourierId) || rateInfo.recommended
            : rateInfo.recommended;
          if (chosen && chosen.rate > 0) {
            delivery_charge = Number(chosen.rate);
            selectedCourierName = chosen.courier_name || '';
            if (chosen.etd) estimatedDelivery = String(chosen.etd);
          }
        }
      } catch (err) {
        console.warn('[Live Shiprocket rate fallback to flat fee]', err.message);
      }
    }
  }
  if (!estimatedDelivery && delivery_type === 'Delivery') {
    const estDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
    estimatedDelivery = estDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  }
  const total_amount = Math.max(0, subtotal + delivery_charge - discount);
  const order_code = makeCode('ORD');
  const hasCustom = verifiedItems.some((i) => i.attachment_path || Object.keys(i.customisation || {}).length > 0);

  const order = await Order.create({
    order_code,
    user_id: req.user ? req.user._id : null,
    customer_name, phone, email, delivery_type, address,
    coupon_code: couponRes.coupon ? couponRes.coupon.code : '',
    customer_notes, subtotal, delivery_charge, discount, total_amount,
    order_status: payment_method === 'cod' ? 'Processing' : 'Pending payment',
    production_stage: hasCustom ? 'Design Received' : 'In Production',
    payment_method, payment_status: 'Pending',
    courier_name: selectedCourierName,
    estimated_delivery: estimatedDelivery,
    items: verifiedItems.map(({ track_stock, ...rest }) => rest),
  });

  for (const vi of verifiedItems) {
    if (vi.track_stock) {
      const prod = await Product.findById(vi.product_id);
      if (prod) {
        const nextQty = Math.max(0, Number(prod.stock_qty) - vi.quantity);
        prod.stock_qty = nextQty;
        prod.stock_status = nextQty === 0 ? 'Out of Stock' : nextQty <= prod.low_stock_threshold ? 'Low Stock' : 'In Stock';
        await prod.save();
      }
    }
  }

  let autoShipResult = null;
  if (payment_method === 'cod') {
    autoShipResult = await tryAutoShiprocket(order);
  }
  // Always send order confirmation email when email is provided (both COD & Razorpay)
  await trySendPaymentReceipt(order, '');

  res.status(201).json({
    ok: true,
    order: { ...order.toObject(), id: String(order._id) },
    auto_shiprocket: autoShipResult,
  });
});

router.get('/orders/track', async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const phone = String(req.query.phone || '').replace(/\D/g, '');
  if (!code || phone.length < 4) return res.status(400).json({ error: 'Enter Order ID and phone number.' });
  const order = await Order.findOne({ order_code: code }).lean();
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (!String(order.phone).replace(/\D/g, '').endsWith(phone.slice(-6))) {
    return res.status(403).json({ error: 'Phone number does not match this order.' });
  }
  res.json({ order: { ...order, id: String(order._id) }, items: order.items || [] });
});

router.post('/payments/razorpay/create-order', async (req, res) => {
  const order = await Order.findOne({ order_code: String(req.body.order_code || '') });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.payment_status === 'Paid') return res.status(400).json({ error: 'Already paid.' });
  const amountPaise = Math.round(Number(order.total_amount) * 100);

  if (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) {
    try {
      const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: order.order_code }),
      });
      const data = await r.json();
      if (!r.ok) return res.status(502).json({ error: data?.error?.description || 'Razorpay error' });
      await Payment.create({
        order: order._id, order_code: order.order_code, customer_name: order.customer_name,
        gateway: 'razorpay', gateway_order_id: data.id, amount: order.total_amount, status: 'Created',
      });
      return res.json({ mode: 'live', key_id: RAZORPAY_KEY_ID, gateway_order_id: data.id, amount: amountPaise, currency: 'INR' });
    } catch {
      return res.status(502).json({ error: 'Unable to reach Razorpay API.' });
    }
  }

  const demoId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
  await Payment.create({
    order: order._id, order_code: order.order_code, customer_name: order.customer_name,
    gateway: 'razorpay_demo', gateway_order_id: demoId, amount: order.total_amount, status: 'Created',
  });
  res.json({ mode: 'demo', gateway_order_id: demoId, amount: amountPaise, currency: 'INR' });
});

router.post('/payments/razorpay/verify', async (req, res) => {
  const { order_code, razorpay_order_id, razorpay_payment_id, razorpay_signature, mode } = req.body;
  const order = await Order.findOne({ order_code: String(order_code || '') });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const pay = await Payment.findOne({ order: order._id, gateway_order_id: String(razorpay_order_id || '') }).sort({ created_at: -1 });
  if (!pay) return res.status(400).json({ error: 'Payment record not found.' });
  if (pay.status === 'Paid') return res.json({ ok: true, payment_status: 'Paid', order_status: order.order_status });

  if (RAZORPAY_KEY_SECRET && pay.gateway === 'razorpay') {
    const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (expected !== razorpay_signature) {
      pay.status = 'Failed'; await pay.save();
      order.payment_status = 'Failed'; await order.save();
      return res.status(400).json({ error: 'Invalid payment signature.' });
    }
    pay.gateway_payment_id = String(razorpay_payment_id);
    pay.gateway_signature = String(razorpay_signature);
    pay.status = 'Paid';
    pay.verified_at = new Date();
    await pay.save();
    order.payment_status = 'Paid';
    order.order_status = 'Processing';
    await order.save();
    const autoShip = await tryAutoShiprocket(order);
    const receiptEmail = await trySendPaymentReceipt(order, pay.gateway_payment_id);
    return res.json({
      ok: true,
      payment_status: 'Paid',
      order_status: 'Processing',
      payment_id: pay.gateway_payment_id,
      receipt_email_sent: Boolean(receiptEmail?.sent),
      auto_shiprocket: autoShip,
      order: { ...order.toObject(), id: String(order._id) },
    });
  }

  if (mode === 'demo' && !RAZORPAY_KEY_SECRET && pay.gateway === 'razorpay_demo') {
    const pid = `pay_demo_${crypto.randomBytes(6).toString('hex')}`;
    pay.gateway_payment_id = pid; pay.status = 'Paid'; pay.verified_at = new Date(); await pay.save();
    order.payment_status = 'Paid'; order.order_status = 'Processing'; await order.save();
    const autoShip = await tryAutoShiprocket(order);
    const receiptEmail = await trySendPaymentReceipt(order, pid);
    return res.json({
      ok: true,
      demo: true,
      payment_id: pid,
      payment_status: 'Paid',
      order_status: 'Processing',
      receipt_email_sent: Boolean(receiptEmail?.sent),
      auto_shiprocket: autoShip,
      order: { ...order.toObject(), id: String(order._id) },
    });
  }

  res.status(400).json({ error: 'Invalid verification request.' });
});

router.post('/payments/razorpay/webhook', async (req, res) => {
  if (!RAZORPAY_WEBHOOK_SECRET) return res.json({ ignored: true });
  const sig = String(req.headers['x-razorpay-signature'] || '');
  const expected = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET).update(req.rawBody || JSON.stringify(req.body)).digest('hex');
  if (sig !== expected) return res.status(400).json({ error: 'Invalid webhook signature.' });
  const eventId = String(req.headers['x-razorpay-event-id'] || '');
  if (eventId && await Payment.findOne({ raw_event_id: eventId })) return res.json({ ok: true, duplicate: true });
  const entity = req.body?.payload?.payment?.entity;
  if (req.body?.event === 'payment.captured' && entity?.order_id) {
    const pay = await Payment.findOne({ gateway_order_id: entity.order_id });
    if (pay && pay.status !== 'Paid') {
      pay.gateway_payment_id = entity.id || '';
      pay.status = 'Paid'; pay.verified_at = new Date(); pay.raw_event_id = eventId;
      await pay.save();
      const order = await Order.findById(pay.order);
      if (order) {
        order.payment_status = 'Paid';
        order.order_status = 'Processing';
        await order.save();
        await tryAutoShiprocket(order);
        await trySendPaymentReceipt(order, pay.gateway_payment_id);
      }
    }
  }
  res.json({ ok: true });
});

// Shiprocket Webhook for two-way live status sync (Cancelled, Delivered, Shipped, etc.)
router.post('/shiprocket/webhook', async (req, res) => {
  try {
    const body = req.body || {};
    const orderCode = String(body.order_id || body.channel_order_id || '').trim();
    const srStatus = String(body.current_status || body.status || '').toUpperCase();
    if (!orderCode) return res.json({ ok: true, ignored: true });

    const order = await Order.findOne({ order_code: orderCode });
    if (!order) return res.json({ ok: true, not_found: true });

    if (srStatus.includes('CANCEL')) {
      order.order_status = 'Cancelled';
    } else if (srStatus.includes('DELIVER')) {
      order.order_status = 'Completed';
    } else if (srStatus.includes('RTO')) {
      order.order_status = 'Cancelled';
    } else if (srStatus.includes('SHIP') || srStatus.includes('TRANSIT') || srStatus.includes('PICK')) {
      order.order_status = 'Processing';
    }
    if (body.awb) order.awb_code = String(body.awb);
    if (body.courier_name) order.courier_name = String(body.courier_name);
    if (body.awb) order.tracking_url = `https://shiprocket.co/tracking/${body.awb}`;
    await order.save();
    await logAudit(null, 'WEBHOOK', 'shiprocket', `${order.order_code} -> ${srStatus}`);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
