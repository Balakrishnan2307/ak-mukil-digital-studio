const nodemailer = require('nodemailer');
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, BREVO_API_KEY, RESEND_API_KEY } = require('./config');

function isSmtpConfigured() {
  return Boolean(BREVO_API_KEY || RESEND_API_KEY || (SMTP_HOST && SMTP_USER && SMTP_PASS));
}

async function sendViaProvider({ to, subject, text, html }) {
  // 1. Brevo HTTP API (works on Render Free tier!)
  if (BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'AK Mukil Digital Studio', email: SMTP_FROM || 'akdigitalstudio15@gmail.com' },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Brevo API error ${res.status}`);
    }
    return { sent: true, mode: 'brevo' };
  }

  // 2. Resend HTTP API (works on Render Free tier!)
  if (RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `AK Mukil Digital Studio <${SMTP_FROM || 'onboarding@resend.dev'}>`,
        to: [to],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Resend API error ${res.status}`);
    }
    return { sent: true, mode: 'resend' };
  }

  // 3. Fallback to SMTP (works locally; Render Free blocks port 587/465)
  const transporter = getTransporter();
  if (!transporter) return { sent: false, mode: 'preview' };
  await transporter.sendMail({
    from: `"AK Mukil Digital Studio" <${SMTP_FROM}>`,
    to,
    subject,
    text,
    html,
  });
  return { sent: true, mode: 'smtp' };
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendAdminConfirmationEmail({ userId, name, email, phone, confirmUrl, expiresAt }) {
  const safeUserId = escapeHtml(userId || 'Pending');
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone || 'Not provided');
  const requestedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const expiryText = new Date(expiresAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const subject = 'Confirm Your Admin Account — AK Mukil Digital Studio';
  const text = [
    `Hello ${name},`,
    '',
    'A request was submitted to create an Admin account for AK Mukil Digital Studio.',
    '',
    'Account Information:',
    `- Auto-Generated User ID: ${userId}`,
    `- Full Name: ${name}`,
    `- Admin Email: ${email}`,
    `- Phone Number: ${phone || 'Not provided'}`,
    '- Role: Admin',
    `- Requested At: ${requestedAt}`,
    `- Link Expires At: ${expiryText}`,
    '',
    'Confirm and create your Admin account by opening this link:',
    confirmUrl,
    '',
    'Your account will NOT be created until you click the confirmation link above.',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#faf7f2;padding:28px 16px;color:#162022;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3dbd0;border-radius:16px;overflow:hidden;">
        <div style="background:#062125;color:#f3d9a4;padding:22px 26px;">
          <h1 style="margin:0;font-size:20px;color:#ffffff;">AK Mukil Digital Studio</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#f3d9a4;">Admin Account Confirmation Required</p>
        </div>
        <div style="padding:26px;">
          <p style="margin:0 0 14px;font-size:15px;">Hello <strong>${safeName}</strong>,</p>
          <p style="margin:0 0 18px;font-size:14px;color:#526164;line-height:1.6;">
            We received a request to create a new <strong>Admin</strong> account. Please review the details below and click <strong>Confirm &amp; Create Account</strong> to activate it.
          </p>
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:22px;background:#faf7f2;border-radius:10px;overflow:hidden;">
            <tr><td style="padding:10px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Auto-Generated User ID</td><td style="padding:10px 14px;font-weight:700;color:#0c3d43;border-bottom:1px solid #e3dbd0;">${safeUserId}</td></tr>
            <tr><td style="padding:10px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Full Name</td><td style="padding:10px 14px;font-weight:600;border-bottom:1px solid #e3dbd0;">${safeName}</td></tr>
            <tr><td style="padding:10px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Admin Email</td><td style="padding:10px 14px;font-weight:600;border-bottom:1px solid #e3dbd0;">${safeEmail}</td></tr>
            <tr><td style="padding:10px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Phone Number</td><td style="padding:10px 14px;font-weight:600;border-bottom:1px solid #e3dbd0;">${safePhone}</td></tr>
            <tr><td style="padding:10px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Role</td><td style="padding:10px 14px;font-weight:600;border-bottom:1px solid #e3dbd0;">Admin</td></tr>
            <tr><td style="padding:10px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Requested At</td><td style="padding:10px 14px;border-bottom:1px solid #e3dbd0;">${escapeHtml(requestedAt)}</td></tr>
            <tr><td style="padding:10px 14px;color:#526164;">Link Expires</td><td style="padding:10px 14px;">${escapeHtml(expiryText)}</td></tr>
          </table>
          <div style="text-align:center;margin:26px 0;">
            <a href="${escapeHtml(confirmUrl)}" style="display:inline-block;background:#0c3d43;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:999px;">
              Confirm &amp; Create Account
            </a>
          </div>
          <p style="margin:0 0 10px;font-size:12px;color:#526164;word-break:break-all;">
            Or copy this link into your browser:<br />
            <a href="${escapeHtml(confirmUrl)}" style="color:#0c3d43;">${escapeHtml(confirmUrl)}</a>
          </p>
          <p style="margin:16px 0 0;font-size:12px;color:#8a9496;">
            Note: Your password is encrypted and never sent in plain text. Your account will NOT be created until you click Confirm. If you did not request this, ignore this email.
          </p>
        </div>
      </div>
    </div>
  `;

  if (!isSmtpConfigured()) {
    return { sent: false, mode: 'preview' };
  }
  return sendViaProvider({ to: email, subject, text, html });
}

async function sendPaymentReceiptEmail({ order, paymentId = '' }) {
  const toEmail = String(order.email || '').trim();
  if (!toEmail) return { sent: false, reason: 'no_email' };
  if (!isSmtpConfigured()) return { sent: false, mode: 'preview' };

  const paidAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const items = Array.isArray(order.items) ? order.items : [];
  const itemRowsHtml = items.map((it) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e3dbd0;">${escapeHtml(it.item_name)} × ${Number(it.quantity || 1)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e3dbd0;text-align:right;font-weight:600;">₹${Number(it.unit_price || 0) * Number(it.quantity || 1)}</td>
    </tr>
  `).join('');

  const itemLinesText = items.map((it) => `- ${it.item_name} x ${Number(it.quantity || 1)} = Rs.${Number(it.unit_price || 0) * Number(it.quantity || 1)}`);

  const subject = `Payment Receipt — Order ${order.order_code} | AK Mukil Digital Studio`;
  const text = [
    `Hello ${order.customer_name},`,
    '',
    'Thank you for your payment! Here are your complete order & payment details:',
    '',
    `Order ID: ${order.order_code}`,
    `Payment Status: ${order.payment_status}`,
    paymentId ? `Payment ID: ${paymentId}` : null,
    `Payment Method: ${order.payment_method === 'cod' ? 'Cash on Delivery / Pay at Pickup' : 'Online (Razorpay)'}`,
    `Paid At: ${paidAt}`,
    '',
    'Items:',
    ...itemLinesText,
    `Subtotal: Rs.${order.subtotal}`,
    `Delivery Charge: Rs.${order.delivery_charge || 0}`,
    order.discount ? `Discount (${order.coupon_code || 'Coupon'}): -Rs.${order.discount}` : null,
    `Total Amount: Rs.${order.total_amount}`,
    '',
    `Delivery Type: ${order.delivery_type}`,
    order.address ? `Shipping Address: ${order.address}` : null,
    order.awb_code ? `Courier: ${order.courier_name || 'Shiprocket'} | AWB: ${order.awb_code}` : null,
    order.tracking_url ? `Track Shipment: ${order.tracking_url}` : null,
    '',
    'For any help, call/WhatsApp +91 73057 38603.',
    '— AK Mukil Digital Studio, Trichy Sirugambur',
  ].filter(Boolean).join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#faf7f2;padding:28px 16px;color:#162022;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e3dbd0;border-radius:16px;overflow:hidden;">
        <div style="background:#062125;color:#f3d9a4;padding:22px 26px;">
          <h1 style="margin:0;font-size:20px;color:#ffffff;">AK Mukil Digital Studio</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#f3d9a4;">Payment Receipt &amp; Order Confirmation</p>
        </div>
        <div style="padding:26px;">
          <p style="margin:0 0 12px;font-size:15px;">Hello <strong>${escapeHtml(order.customer_name)}</strong>,</p>
          <p style="margin:0 0 18px;font-size:14px;color:#526164;">
            Thank you for shopping with us! Your payment details are confirmed below.
          </p>
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:18px;background:#faf7f2;border-radius:10px;overflow:hidden;">
            <tr><td style="padding:9px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Order ID</td><td style="padding:9px 14px;font-weight:700;color:#0c3d43;border-bottom:1px solid #e3dbd0;">${escapeHtml(order.order_code)}</td></tr>
            <tr><td style="padding:9px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Payment Status</td><td style="padding:9px 14px;font-weight:700;color:#166a45;border-bottom:1px solid #e3dbd0;">${escapeHtml(order.payment_status)}</td></tr>
            ${paymentId ? `<tr><td style="padding:9px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Payment ID</td><td style="padding:9px 14px;font-weight:600;border-bottom:1px solid #e3dbd0;">${escapeHtml(paymentId)}</td></tr>` : ''}
            <tr><td style="padding:9px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Payment Method</td><td style="padding:9px 14px;border-bottom:1px solid #e3dbd0;">${escapeHtml(order.payment_method === 'cod' ? 'COD / Pay at Pickup' : 'Online (Razorpay)')}</td></tr>
            <tr><td style="padding:9px 14px;color:#526164;border-bottom:1px solid #e3dbd0;">Date &amp; Time</td><td style="padding:9px 14px;border-bottom:1px solid #e3dbd0;">${escapeHtml(paidAt)}</td></tr>
            <tr><td style="padding:9px 14px;color:#526164;">Delivery Type</td><td style="padding:9px 14px;">${escapeHtml(order.delivery_type)}</td></tr>
            ${order.address ? `<tr><td style="padding:9px 14px;color:#526164;border-top:1px solid #e3dbd0;">Shipping Address</td><td style="padding:9px 14px;border-top:1px solid #e3dbd0;">${escapeHtml(order.address)}</td></tr>` : ''}
            ${order.awb_code ? `<tr><td style="padding:9px 14px;color:#526164;border-top:1px solid #e3dbd0;">Shiprocket Tracking</td><td style="padding:9px 14px;border-top:1px solid #e3dbd0;font-weight:600;">${escapeHtml(order.courier_name || 'Shiprocket')} · AWB: ${escapeHtml(order.awb_code)}</td></tr>` : ''}
          </table>

          <h3 style="margin:0 0 8px;font-size:14px;color:#062125;">Ordered Items</h3>
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:16px;">
            ${itemRowsHtml}
            <tr><td style="padding:8px 12px;color:#526164;">Subtotal</td><td style="padding:8px 12px;text-align:right;">₹${Number(order.subtotal || 0)}</td></tr>
            <tr><td style="padding:8px 12px;color:#526164;">Delivery Charge</td><td style="padding:8px 12px;text-align:right;">₹${Number(order.delivery_charge || 0)}</td></tr>
            ${order.discount ? `<tr><td style="padding:8px 12px;color:#166a45;">Discount (${escapeHtml(order.coupon_code || 'Coupon')})</td><td style="padding:8px 12px;text-align:right;color:#166a45;">-₹${Number(order.discount)}</td></tr>` : ''}
            <tr><td style="padding:10px 12px;font-weight:700;font-size:15px;border-top:2px solid #0c3d43;">Total Amount</td><td style="padding:10px 12px;text-align:right;font-weight:700;font-size:15px;color:#0c3d43;border-top:2px solid #0c3d43;">₹${Number(order.total_amount || 0)}</td></tr>
          </table>

          ${order.tracking_url ? `<div style="text-align:center;margin:20px 0;"><a href="${escapeHtml(order.tracking_url)}" style="display:inline-block;background:#0c3d43;color:#ffffff;text-decoration:none;font-weight:700;font-size:13.5px;padding:11px 24px;border-radius:999px;">Track Shipment</a></div>` : ''}
          <p style="margin:14px 0 0;font-size:12px;color:#526164;">Need help? Call / WhatsApp <strong>+91 73057 38603</strong> · Trichy Sirugambur</p>
        </div>
      </div>
    </div>
  `;

  return sendViaProvider({ to: toEmail, subject, text, html });
}

module.exports = { isSmtpConfigured, sendAdminConfirmationEmail, sendPaymentReceiptEmail };
