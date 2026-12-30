const crypto = require('node:crypto');
const { SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD, SHIPROCKET_PICKUP_LOCATION } = require('./config');

const BASE_URL = 'https://apiv2.shiprocket.in/v1/external';
let cachedToken = null;
let cachedAt = 0;

function isConfigured() {
  return Boolean(SHIPROCKET_EMAIL && SHIPROCKET_PASSWORD);
}

async function getToken() {
  // Shiprocket tokens remain valid for ~10 days; refresh every 8 days
  if (cachedToken && Date.now() - cachedAt < 8 * 24 * 60 * 60 * 1000) {
    return cachedToken;
  }
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: SHIPROCKET_EMAIL, password: SHIPROCKET_PASSWORD }),
  });
  const data = await res.json();
  if (!res.ok || !data.token) {
    throw new Error(data.message || 'Shiprocket login failed. Check SHIPROCKET_EMAIL & SHIPROCKET_PASSWORD in backend/.env.');
  }
  cachedToken = data.token;
  cachedAt = Date.now();
  return cachedToken;
}

function extractPincode(address) {
  const match = String(address || '').match(/\b\d{6}\b/);
  return match ? match[0] : '621213'; // fallback Trichy area pincode
}

let cachedPickupLocation = null;

async function resolvePickupLocation(token) {
  if (cachedPickupLocation) return cachedPickupLocation;
  try {
    const res = await fetch(`${BASE_URL}/settings/company/pickup`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    const list = data?.data?.shipping_address || [];
    if (list.length > 0) {
      const exact = list.find((a) => a.pickup_location === SHIPROCKET_PICKUP_LOCATION);
      const chosen = exact ? exact.pickup_location : list[0].pickup_location;
      if (chosen) {
        cachedPickupLocation = chosen;
        return chosen;
      }
    }
  } catch { /* fallback below */ }
  return SHIPROCKET_PICKUP_LOCATION || 'work';
}

async function createShipment(order, items) {
  if (!isConfigured()) {
    // Safe Demo Mode so the shop owner can preview the workflow before adding Shiprocket API User keys
    const demoAwb = `SRDEMO${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return {
      mode: 'demo',
      shiprocket_order_id: `SR-ORD-${order.id}`,
      shiprocket_shipment_id: `SR-SHP-${order.id}`,
      awb_code: demoAwb,
      courier_name: 'ST Courier (Demo)',
      tracking_url: `https://shiprocket.co/tracking/${demoAwb}`,
      message: 'Shiprocket credentials not configured in backend/.env yet — created a demo shipment.',
    };
  }

  const token = await getToken();
  const pickupLocation = await resolvePickupLocation(token);
  const [firstName, ...rest] = String(order.customer_name || 'Customer').trim().split(/\s+/);
  const lastName = rest.join(' ') || '.';
  const cleanPhone = String(order.phone || '').replace(/\D/g, '').slice(-10) || '9999999999';
  const pincode = extractPincode(order.address);
  const nowDate = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const payload = {
    order_id: order.order_code,
    order_date: nowDate,
    pickup_location: pickupLocation,
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: order.address || 'Sirugambur, Tiruchirappalli',
    billing_city: 'Tiruchirappalli',
    billing_pincode: pincode,
    billing_state: 'Tamil Nadu',
    billing_country: 'India',
    billing_email: order.email || 'customer@akmukilstudio.com',
    billing_phone: cleanPhone,
    shipping_is_billing: true,
    order_items: items.map((it) => ({
      name: it.item_name,
      sku: `SKU-${it.product_id || it.id}`,
      units: Number(it.quantity || 1),
      selling_price: Number(it.unit_price || 0),
    })),
    payment_method: order.payment_status === 'Paid' ? 'Prepaid' : 'COD',
    sub_total: Number(order.total_amount || 0),
    length: 25,
    breadth: 20,
    height: 8,
    weight: 0.5,
  };

  const res = await fetch(`${BASE_URL}/orders/create/adhoc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.order_id) {
    const errDetails = data.errors ? ` (${JSON.stringify(data.errors)})` : '';
    throw new Error(`${data.message || 'Shiprocket order creation failed.'}${errDetails}`);
  }

  return {
    mode: 'live',
    shiprocket_order_id: String(data.order_id || ''),
    shiprocket_shipment_id: String(data.shipment_id || ''),
    awb_code: String(data.awb_code || ''),
    courier_name: String(data.courier_name || 'Assigned in Shiprocket'),
    tracking_url: data.awb_code ? `https://shiprocket.co/tracking/${data.awb_code}` : 'https://app.shiprocket.in/seller/orders',
  };
}

async function cancelShipment(shiprocketOrderId) {
  const idStr = String(shiprocketOrderId || '').trim();
  if (!idStr) return { skipped: true, reason: 'no_id' };
  if (!isConfigured() || idStr.startsWith('SR-ORD-')) {
    return { cancelled: true, mode: 'demo' };
  }
  const numericId = Number(idStr);
  if (!Number.isFinite(numericId)) {
    return { skipped: true, reason: 'non_numeric_id' };
  }
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/orders/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ids: [numericId] }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { cancelled: false, error: data.message || `Shiprocket cancel HTTP ${res.status}` };
    }
    return { cancelled: true, mode: 'live', message: data.message || 'Cancelled in Shiprocket' };
  } catch (err) {
    return { cancelled: false, error: err.message };
  }
}

module.exports = { isConfigured, createShipment, cancelShipment };
