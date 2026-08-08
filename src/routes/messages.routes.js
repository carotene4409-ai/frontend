const express = require('express');
const router = express.Router();
const messages = require('../db/messages');
const { requireAdmin } = require('../middleware/auth');

router.get('/recent', async (req, res, next) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
        res.json(await messages.getRecentMessages(limit));
    } catch (err) { next(err); }
});

router.delete('/admin', requireAdmin, async (req, res, next) => {
    try { await messages.deleteAllMessages(); res.json({ ok: true }); } catch (err) { next(err); }
});

module.exports = router;
