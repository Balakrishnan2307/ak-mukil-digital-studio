const express = require('express');
const crypto = require('node:crypto');
const { User, Order, PendingAdmin } = require('../models');
const { hashPassword, verifyPassword, signToken, safeUser, requireAuth } = require('../auth');
const { logAudit } = require('../db');
const { ADMIN_SETUP_KEY, NODE_ENV, APP_BASE_URL } = require('../config');
const { sendAdminConfirmationEmail } = require('../mailer');

const router = express.Router();

function generateUserId(prefix = 'ADM') {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(2).toString('hex').toUpperCase();
  const tail = String(Date.now()).slice(-3);
  return `${prefix}-${year}-${tail}${code}`;
}

// Step 1: Request new Admin account -> sends confirmation email with full details.
// Account is NOT created until the confirmation link in the email is clicked.
router.post('/setup-admin', async (req, res) => {
  if (ADMIN_SETUP_KEY && String(req.body.setup_key || '').trim() !== ADMIN_SETUP_KEY) {
    return res.status(403).json({ error: 'Invalid admin setup key.' });
  }
  if (!ADMIN_SETUP_KEY && NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Admin signup is disabled in production without ADMIN_SETUP_KEY.' });
  }

  const name = String(req.body.name || 'Admin').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');

  if (!name) return res.status(400).json({ error: 'Please enter full name.' });
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'Please enter a valid Admin email / User ID.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (await User.findOne({ email })) return res.status(409).json({ error: 'An account with this email already exists.' });

  // Remove any previous pending request for the same email
  await PendingAdmin.deleteMany({ email });

  const rawToken = crypto.randomBytes(32).toString('hex');
  const userId = generateUserId('ADM');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await PendingAdmin.create({
    token: rawToken,
    user_id: userId,
    name,
    email,
    phone,
    password_hash: hashPassword(password),
    expires_at: expiresAt,
  });

  const confirmUrl = `${APP_BASE_URL}/api/auth/confirm-admin?token=${rawToken}`;

  let mailResult;
  try {
    mailResult = await sendAdminConfirmationEmail({ userId, name, email, phone, confirmUrl, expiresAt });
  } catch (err) {
    await PendingAdmin.deleteOne({ token: rawToken });
    const msg = /timeout|ETIMEDOUT|ECONNREFUSED|ENETUNREACH/i.test(err.message || '')
      ? 'Email server timed out on live host (Render Free blocks SMTP port 587/465). Please sign in with your default Admin account and add new Admins under Staff Access, or switch to an HTTPS email API (Brevo/Resend).'
      : `Could not send confirmation email: ${err.message}`;
    return res.status(502).json({ error: msg });
  }

  await logAudit(null, 'REQUEST_ADMIN', 'pending_admin', `${userId} / ${email} (${mailResult.mode})`);

  res.status(202).json({
    ok: true,
    pending: true,
    mail_sent: mailResult.sent,
    mode: mailResult.mode,
    details: {
      user_id: userId,
      name,
      email,
      phone: phone || 'Not provided',
      role: 'Admin',
      expires_at: expiresAt.toISOString(),
    },
    ...(mailResult.sent ? {} : { confirm_url: confirmUrl }),
    message: mailResult.sent
      ? `Confirmation email sent to ${email}. Click Confirm inside the email to create the Admin account.`
      : `SMTP is not configured yet in backend/.env. Use the preview confirmation link below to confirm & create the account.`,
  });
});

// Step 2: Confirm link clicked from email -> creates the actual Admin account
router.get('/confirm-admin', async (req, res) => {
  const token = String(req.query.token || '').trim();
  const wantsJson = String(req.headers.accept || '').includes('application/json');

  const sendPage = (status, title, subtitle, ok) => {
    if (wantsJson) return res.status(status).json(ok ? { ok: true, message: title } : { error: title });
    res.status(status).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — AK Mukil Digital Studio</title>
</head>
<body style="margin:0;font-family:Inter,Arial,sans-serif;background:#faf7f2;color:#162022;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px;">
  <div style="max-width:460px;width:100%;background:#fff;border:1px solid #e3dbd0;border-radius:18px;padding:34px;text-align:center;box-shadow:0 12px 32px rgba(6,33,37,0.08);">
    <div style="width:58px;height:58px;border-radius:50%;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;font-size:28px;background:${ok ? '#e5f5ec' : '#fce9e9'};color:${ok ? '#166a45' : '#a52c2c'};">
      ${ok ? '✓' : '!'}
    </div>
    <h1 style="margin:0 0 10px;font-size:22px;color:#062125;">${title}</h1>
    <p style="margin:0 0 24px;color:#526164;font-size:14.5px;line-height:1.6;">${subtitle}</p>
    <a href="/admin" style="display:inline-block;background:#0c3d43;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 26px;border-radius:999px;">
      Go to Admin Login
    </a>
  </div>
</body>
</html>`);
  };

  if (!token) return sendPage(400, 'Invalid Confirmation Link', 'Missing confirmation token.', false);

  const pending = await PendingAdmin.findOne({ token });
  if (!pending || pending.expires_at < new Date()) {
    if (pending) await PendingAdmin.deleteOne({ _id: pending._id });
    return sendPage(400, 'Link Expired or Already Used', 'Please submit a new Create Admin request from the Admin Portal.', false);
  }

  if (await User.findOne({ email: pending.email })) {
    await PendingAdmin.deleteOne({ _id: pending._id });
    return sendPage(409, 'Account Already Exists', `An account for ${pending.email} is already active. You can sign in now.`, true);
  }

  const admin = await User.create({
    user_id: pending.user_id || generateUserId('ADM'),
    name: pending.name,
    email: pending.email,
    phone: pending.phone,
    password_hash: pending.password_hash,
    role: 'admin',
    active: true,
  });

  await PendingAdmin.deleteOne({ _id: pending._id });
  await logAudit(admin, 'CONFIRM_ADMIN', 'user', `${admin.user_id} / ${admin.email}`);

  return sendPage(
    200,
    'Admin Account Confirmed & Created!',
    `Your Admin account is now active!<br/><strong>User ID:</strong> ${admin.user_id}<br/><strong>Email:</strong> ${admin.email}<br/>Click below to sign in using your User ID or Email.`,
    true
  );
});

router.post('/login', async (req, res) => {
  const identifier = String(req.body.email || req.body.user_id || '').trim();
  const password = String(req.body.password || '');
  const user = identifier.includes('@')
    ? await User.findOne({ email: identifier.toLowerCase() })
    : await User.findOne({ user_id: identifier.toUpperCase() });
  if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid User ID / email or password.' });
  }
  const token = signToken({ sub: String(user._id), role: user.role });
  await logAudit(user, 'LOGIN', 'user', user.email);
  res.setHeader('Set-Cookie', `shop_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 86400}`);
  res.json({ token, user: safeUser(user) });
});

router.post('/register', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();
  const password = String(req.body.password || '');
  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
  }
  if (await User.findOne({ email })) {
    return res.status(409).json({ error: 'Account already exists with this email.' });
  }
  const user = await User.create({ name, email, phone, address, password_hash: hashPassword(password), role: 'customer' });
  const token = signToken({ sub: String(user._id), role: user.role });
  res.setHeader('Set-Cookie', `shop_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 86400}`);
  res.status(201).json({ token, user: safeUser(user) });
});

router.post('/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'shop_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: safeUser(req.user) });
});

router.put('/profile', requireAuth, async (req, res) => {
  const name = String(req.body.name || req.user.name).trim();
  const phone = String(req.body.phone ?? req.user.phone).trim();
  const address = String(req.body.address ?? req.user.address).trim();
  const updated = await User.findByIdAndUpdate(req.user._id, { name, phone, address }, { new: true });
  res.json({ user: safeUser(updated) });
});

router.get('/my-orders', requireAuth, async (req, res) => {
  const orders = await Order.find({
    $or: [{ user_id: req.user._id }, { email: new RegExp(`^${req.user.email}$`, 'i') }],
  }).sort({ created_at: -1 }).lean();
  res.json(orders.map((o) => ({ ...o, id: String(o._id) })));
});

module.exports = router;
