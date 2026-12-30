const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const ROOT_DIR = path.resolve(__dirname, '..');
loadEnvFile(path.join(ROOT_DIR, '.env'));

const UPLOAD_DIR = path.join(ROOT_DIR, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

module.exports = {
  PORT: Number(process.env.PORT || 4000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  MONGODB_URI: (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ak_mukil_studio').trim(),
  TOKEN_SECRET: (process.env.TOKEN_SECRET || crypto.randomBytes(32).toString('hex')).trim(),
  DEFAULT_ADMIN_EMAIL: (process.env.DEFAULT_ADMIN_EMAIL || 'admin@akmukilstudio.com').trim(),
  DEFAULT_ADMIN_PASSWORD: (process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@12345').trim(),
  ADMIN_SETUP_KEY: (process.env.ADMIN_SETUP_KEY || '').trim(),
  APP_BASE_URL: (process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 4000}`).trim().replace(/\/$/, ''),
  SMTP_HOST: (process.env.SMTP_HOST || '').trim(),
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: (process.env.SMTP_USER || '').trim(),
  SMTP_PASS: (process.env.SMTP_PASS || '').trim(),
  SMTP_FROM: (process.env.SMTP_FROM || process.env.SMTP_USER || 'akdigitalstudio15@gmail.com').trim(),
  BREVO_API_KEY: (process.env.BREVO_API_KEY || '').trim(),
  RESEND_API_KEY: (process.env.RESEND_API_KEY || '').trim(),
  RAZORPAY_KEY_ID: (process.env.RAZORPAY_KEY_ID || '').trim(),
  RAZORPAY_KEY_SECRET: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  RAZORPAY_WEBHOOK_SECRET: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
  SHIPROCKET_EMAIL: (process.env.SHIPROCKET_EMAIL || '').trim(),
  SHIPROCKET_PASSWORD: (process.env.SHIPROCKET_PASSWORD || '').trim(),
  SHIPROCKET_PICKUP_LOCATION: (process.env.SHIPROCKET_PICKUP_LOCATION || 'Primary').trim(),
  UPLOAD_DIR,
  FRONTEND_DIST: path.resolve(ROOT_DIR, '..', 'frontend', 'dist'),
};
