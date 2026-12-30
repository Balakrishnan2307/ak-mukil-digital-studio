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
let cachedPickupPincode = null;

async function resolvePickupInfo(token) {
  if (cachedPickupLocation && cachedPickupPincode) {
    return { location: cachedPickupLocation, pincode: cachedPickupPincode };
  }
  try {
    const res = await fetch(`${BASE_URL}/settings/company/pickup`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    const list = data?.data?.shipping_address || [];
    if (list.length > 0) {
      const exact = list.find((a) => a.pickup_location === SHIPROCKET_PICKUP_LOCATION);
      const chosen = exact || list[0];
      if (chosen?.pickup_location) {
        cachedPickupLocation = chosen.pickup_location;
        cachedPickupPincode = String(chosen.pin_code || '621213');
        return { location: cachedPickupLocation, pincode: cachedPickupPincode };
      }
    }
  } catch { /* fallback below */ }
  return { location: SHIPROCKET_PICKUP_LOCATION || 'work', pincode: '621213' };
}

async function resolvePickupLocation(token) {
  const info = await resolvePickupInfo(token);
  return info.location;
}

async function getCourierRates({ deliveryPincode, weightKg = 0.5, cod = false }) {
  const cleanPin = String(deliveryPincode || '').replace(/\D/g, '').slice(0, 6);
  if (cleanPin.length !== 6) {
    throw new Error('Please enter a valid 6-digit pincode.');
  }
  if (!isConfigured()) {
    return {
      mode: 'demo',
      serviceable: true,
      pickup_pincode: '621213',
      delivery_pincode: cleanPin,
      weight_kg: weightKg,
      recommended: {
        courier_company_id: 0,
        courier_name: 'ST Courier (Demo)',
        rate: 60,
        etd: '3-5 days',
      },
      couriers: [
        { courier_company_id: 0, courier_name: 'ST Courier (Demo)', rate: 60, etd: '3-5 days' },
      ],
    };
  }

  const token = await getToken();
  const pickup = await resolvePickupInfo(token);
  const url = `${BASE_URL}/courier/serviceability/?pickup_postcode=${encodeURIComponent(pickup.pincode)}&delivery_postcode=${encodeURIComponent(cleanPin)}&weight=${encodeURIComponent(weightKg)}&cod=${cod ? 1 : 0}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Unable to fetch Shiprocket shipping rates.');
  }

  const companies = data?.data?.available_courier_companies || [];
  if (companies.length === 0) {
    return {
      mode: 'live',
      serviceable: false,
      pickup_pincode: pickup.pincode,
      delivery_pincode: cleanPin,
      weight_kg: weightKg,
      recommended: null,
      couriers: [],
      message: `Delivery not serviceable to pincode ${cleanPin}.`,
    };
  }

  const mapped = companies
    .map((c) => ({
      courier_company_id: c.courier_company_id,
      courier_name: c.courier_name,
      rate: Math.ceil(Number(c.rate || c.freight_charge || 0)),
      etd: c.etd || c.estimated_delivery_days || '3-6 days',
      rating: c.rating || 0,
    }))
    .filter((c) => c.rate > 0)
    .sort((a, b) => a.rate - b.rate);

  const recommended = mapped[0] || null;
  return {
    mode: 'live',
    serviceable: Boolean(recommended),
    pickup_pincode: pickup.pincode,
    delivery_pincode: cleanPin,
    weight_kg: weightKg,
    recommended,
    couriers: mapped.slice(0, 4),
  };
}

async function createShipment(order, items, opts = {}) {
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
  const totalQty = (items || []).reduce((s, it) => s + Number(it.quantity || 1), 0);
  const weightKg = Math.max(0.5, Math.min(10, Number((totalQty * 0.5).toFixed(2))));

  const payload = {
    order_id: opts.orderCodeOverride || order.order_code,
    order_date: nowDate,
    pickup_location: pickupLocation,
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: order.address || 'Sirugambur, Tiruchirappalli',
    billing_city: 'Tiruchirappalli',
    billing_pincode: pincode,
    billing_state: 'Tamil Nadu',
    billing_country: 'India',
    billing_email: order.email || 'akdigitalstudio15@gmail.com',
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
    // Keep volumetric weight within the same slab as checkout rate calculation
    length: 20,
    breadth: 15,
    height: 5,
    weight: weightKg,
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

async function getOrderStatus(shiprocketOrderId) {
  const idStr = String(shiprocketOrderId || '').trim();
  if (!idStr || !isConfigured() || idStr.startsWith('SR-ORD-')) return null;
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/orders/show/${encodeURIComponent(idStr)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok || !data?.data) return null;
    const d = data.data;
    const rawStatus = String(d.status || '').toUpperCase();
    return {
      shiprocket_status: rawStatus,
      awb_code: d.shipments?.[0]?.awb || d.awb_code || '',
      courier_name: d.shipments?.[0]?.courier || d.courier_name || '',
    };
  } catch {
    return null;
  }
}

async function updateShipment(order, items = []) {
  const idStr = String(order.shiprocket_order_id || '').trim();
  if (!idStr || !isConfigured() || idStr.startsWith('SR-ORD-')) {
    return { updated: true, mode: 'demo' };
  }
  try {
    const token = await getToken();
    const pickup = await resolvePickupInfo(token);
    const [firstName, ...rest] = String(order.customer_name || 'Customer').trim().split(/\s+/);
    const lastName = rest.join(' ') || '.';
    const cleanPhone = String(order.phone || '').replace(/\D/g, '').slice(-10) || '9999999999';
    const pincode = extractPincode(order.address);
    const orderDate = new Date(order.created_at || Date.now()).toISOString().slice(0, 16).replace('T', ' ');
    const effectiveItems = items.length ? items : order.items || [];
    const totalQty = effectiveItems.reduce((s, it) => s + Number(it.quantity || 1), 0);
    const weightKg = Math.max(0.5, Math.min(10, Number((totalQty * 0.5).toFixed(2))));

    const payload = {
      order_id: order.order_code,
      order_date: orderDate,
      pickup_location: pickup.location,
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: order.address || 'Sirugambur, Tiruchirappalli',
      billing_city: 'Tiruchirappalli',
      billing_pincode: pincode,
      billing_state: 'Tamil Nadu',
      billing_country: 'India',
      billing_email: order.email || 'akdigitalstudio15@gmail.com',
      billing_phone: cleanPhone,
      shipping_is_billing: true,
      order_items: effectiveItems.map((it) => ({
        name: it.item_name,
        sku: `SKU-${it.product_id || it.id}`,
        units: Number(it.quantity || 1),
        selling_price: Number(it.unit_price || 0),
      })),
      payment_method: order.payment_status === 'Paid' ? 'Prepaid' : 'COD',
      sub_total: Number(order.total_amount || 0),
      comment: String(order.internal_notes || order.customer_notes || ''),
      length: 20,
      breadth: 15,
      height: 5,
      weight: weightKg,
    };

    const res = await fetch(`${BASE_URL}/orders/update/adhoc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { updated: false, error: data.message || `Shiprocket update HTTP ${res.status}` };
    }
    return { updated: true, mode: 'live', message: data.message || 'Updated in Shiprocket' };
  } catch (err) {
    return { updated: false, error: err.message };
  }
}

module.exports = { isConfigured, createShipment, cancelShipment, getCourierRates, getOrderStatus, updateShipment };
