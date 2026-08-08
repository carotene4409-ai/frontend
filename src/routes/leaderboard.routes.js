const express = require('express');
const router = express.Router();
const users = require('../db/users');
const { requireAdmin } = require('../middleware/auth');

router.get('/top', async (req, res, next) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
        res.json(await users.getTopScores(limit));
    } catch (err) { next(err); }
});

router.delete('/admin', requireAdmin, async (req, res, next) => {
    try { await users.resetAllScores(); res.json({ ok: true }); } catch (err) { next(err); }
});

module.exports = router;
