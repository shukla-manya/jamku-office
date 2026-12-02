const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { param, query, validationResult } = require('express-validator');
const Document = require('../models/Document');
const Task = require('../models/Task');
const { authRequired, attachUser } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, attachUser);

const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safe);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
});

async function canAccessDoc(req, doc) {
  if (req.userRole === 'admin') return true;
  if (String(doc.uploadedBy) === String(req.user._id)) return true;
  if (doc.taskId) {
    const task = await Task.findById(doc.taskId);
    if (task && String(task.assignedTo) === String(req.user._id)) return true;
  }
  return false;
}

router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'file required' });
  const { clientId, taskId } = req.body;
  if (taskId) {
    const task = await Task.findById(taskId);
    if (!task) return res.status(400).json({ message: 'Invalid task' });
    if (req.userRole !== 'admin' && String(task.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
  }
  const doc = await Document.create({
    originalName: req.file.originalname,
    storedName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    path: req.file.path,
    clientId: clientId || undefined,
    taskId: taskId || undefined,
    uploadedBy: req.user._id,
  });
  res.status(201).json({ document: doc });
});

router.get('/', query('clientId').optional().isMongoId(), query('taskId').optional().isMongoId(), async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const filter = {};
  if (req.query.clientId) filter.clientId = req.query.clientId;
  if (req.query.taskId) filter.taskId = req.query.taskId;

  if (req.userRole !== 'admin') {
    const myTaskIds = await Task.find({ assignedTo: req.user._id }).distinct('_id');
    filter.$or = [{ uploadedBy: req.user._id }, { taskId: { $in: myTaskIds } }];
  }

  const documents = await Document.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ documents });
});

router.get('/:id/download', param('id').isMongoId(), async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  const ok = await canAccessDoc(req, doc);
  if (!ok) return res.status(403).json({ message: 'Forbidden' });
  res.download(doc.path, doc.originalName);
});

router.delete('/:id', param('id').isMongoId(), async (req, res) => {
  if (req.userRole !== 'admin') return res.status(403).json({ message: 'Admin only' });
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  try {
    if (fs.existsSync(doc.path)) fs.unlinkSync(doc.path);
  } catch {}
  await doc.deleteOne();
  res.json({ message: 'Deleted' });
});

module.exports = router;
