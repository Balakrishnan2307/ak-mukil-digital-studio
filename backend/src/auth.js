const crypto = require('node:crypto');
const { TOKEN_SECRET } = require('./config');
const { User } = require('./models');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  const derivedHex = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(originalHex, 'hex');
  const b = Buffer.from(derivedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.split(';').map((c) => c.trim()).find((c) => c.startsWith('shop_token='));
  return match ? decodeURIComponent(match.slice('shop_token='.length)) : null;
}

function safeUser(u) {
  return {
    id: String(u._id),
    user_id: u.user_id || '',
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    address: u.address || '',
    role: u.role,
    created_at: u.created_at,
  };
}

async function optionalAuth(req, _res, next) {
  try {
    const payload = verifyToken(extractToken(req));
    if (payload?.sub) {
      const user = await User.findById(payload.sub);
      if (user && user.active) req.user = user;
    }
  } catch { /* ignore */ }
  next();
}

async function requireAuth(req, res, next) {
  try {
    const payload = verifyToken(extractToken(req));
    if (!payload?.sub) return res.status(401).json({ error: 'Authentication required.' });
    const user = await User.findById(payload.sub);
    if (!user || !user.active) return res.status(401).json({ error: 'Account inactive or not found.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Authentication required.' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    next();
  };
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, safeUser, optionalAuth, requireAuth, requireRole };
