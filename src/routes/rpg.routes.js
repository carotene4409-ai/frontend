const express = require('express');
const router = express.Router();
const rpg = require('../db/rpg');
const { requireAuth } = require('../middleware/auth');

router.get('/me', requireAuth, async (req, res, next) => {
    try { res.json(await rpg.getRpgData(req.user.userId)); } catch (err) { next(err); }
});

router.put('/me', requireAuth, async (req, res, next) => {
    try {
        const level = parseInt(req.body && req.body.level, 10) || 1;
        const exp = parseInt(req.body && req.body.exp, 10) || 0;
        const kills = parseInt(req.body && req.body.kills, 10) || 0;
        res.json(await rpg.saveRpgData(req.user.userId, { level, exp, kills }));
    } catch (err) { next(err); }
});

module.exports = router;
