const express = require('express');
const { Document, PoliceStation, AuditLog } = require('../models');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const documents = await Document.find().sort({ doc_id: -1 }).lean();
    res.json({ documents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { doc_type, file_number, title, status, file_url } = req.body;
    if (!doc_type || !title) {
      return res.status(400).json({ error: 'Document type and title are required.' });
    }

    const station = await PoliceStation.findOne({ station_id: 1 });
    const lastDoc = await Document.findOne().sort({ doc_id: -1 });
    const nextDocId = lastDoc ? lastDoc.doc_id + 1 : 1;

    const doc = await Document.create({
      doc_id: nextDocId,
      file_number: file_number ? file_number.trim() : `VBN-2026-${String(nextDocId).padStart(3, '0')}`,
      station_id: station._id,
      doc_type,
      title: title.trim(),
      status: status || 'RECEIVED',
      uploaded_by: req.user.service_number,
      file_url: file_url || `/docs/doc-${nextDocId}.pdf`,
    });

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'DOCUMENT_ADDED',
      target_collection: 'documents',
      target_id: String(doc.doc_id),
      reason: `Registered ${doc.doc_type} (${doc.file_number}): ${doc.title}`,
      changes: { doc_type, file_number: doc.file_number, status: doc.status },
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
