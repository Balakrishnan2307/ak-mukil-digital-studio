const path = require('node:path');
const multer = require('multer');
const UploadedFile = require('./models/UploadedFile');

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
      return cb(new Error('Only JPG, PNG, WebP, GIF images and PDF files are allowed.'));
    }
    cb(null, true);
  },
});

function handleUpload(fieldName) {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'File exceeds 10 MB limit.' });
        }
        return res.status(400).json({ error: err.message || 'Upload failed.' });
      }
      next();
    });
  };
}

async function saveUploadedFile(file) {
  if (!file) return '';
  const doc = await UploadedFile.create({
    filename: file.originalname || 'upload',
    mimetype: file.mimetype || 'application/octet-stream',
    data: file.buffer,
  });
  return `/api/files/${doc._id}`;
}

module.exports = { handleUpload, saveUploadedFile };
