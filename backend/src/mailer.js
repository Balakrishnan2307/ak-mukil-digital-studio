const nodemailer = require('nodemailer');
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = require('./config');

function isSmtpConfigured() {
  return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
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

  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, mode: 'preview' };
  }

  await transporter.sendMail({
    from: `"AK Mukil Digital Studio" <${SMTP_FROM}>`,
    to: email,
    subject,
    text,
    html,
  });
  return { sent: true, mode: 'smtp' };
}

module.exports = { isSmtpConfigured, sendAdminConfirmationEmail };
