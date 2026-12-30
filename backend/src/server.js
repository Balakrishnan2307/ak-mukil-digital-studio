const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { PORT, CORS_ORIGIN, UPLOAD_DIR, FRONTEND_DIST, DEFAULT_ADMIN_EMAIL } = require('./config');
const { connectDatabase } = require('./db');
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

async function start() {
  await connectDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.use(cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (CORS_ORIGIN.split(',').includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  }));

  app.use(express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl === '/api/payments/razorpay/webhook') req.rawBody = buf.toString('utf8');
    },
  }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static(UPLOAD_DIR));

  const UploadedFile = require('./models/UploadedFile');
  app.get('/api/files/:id', async (req, res) => {
    try {
      const file = await UploadedFile.findById(req.params.id);
      if (!file) return res.status(404).end();
      res.setHeader('Content-Type', file.mimetype);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(file.data);
    } catch {
      res.status(404).end();
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', publicRoutes);
  app.use('/api/admin', adminRoutes);

  if (fs.existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST));
    app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[Server Error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(PORT, () => {
    console.log(`\n✨ AK Mukil Digital Studio (MongoDB + Node.js) running at http://localhost:${PORT}`);
    console.log(`   Admin Portal: http://localhost:${PORT}/admin (${DEFAULT_ADMIN_EMAIL})\n`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
