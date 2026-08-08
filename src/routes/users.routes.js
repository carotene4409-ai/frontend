const express = require('express');
const router = express.Router();
const users = require('../db/users');
const giftcodesDb = require('../db/giftcodes');
const questionsDb = require('../db/questions');
const messagesDb = require('../db/messages');
const transactionsDb = require('../db/transactions');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// ---- Người chơi tự xem hồ sơ của mình ----
router.get('/me', requireAuth, async (req, res, next) => {
    try {
        const user = await users.getUserById(req.user.userId);
        if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
        res.json(user);
    } catch (err) { next(err); }
});

// ---- ADMIN: tra cứu 1 tài khoản theo username ----
router.get('/admin/lookup/:username', requireAdmin, async (req, res, next) => {
    try {
        const user = await users.getUserByUsername(req.params.username.toLowerCase());
        if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
        res.json({ username: user.username, gold: user.gold, score: user.score, lastWithdrawDate: user.last_withdraw_date });
    } catch (err) { next(err); }
});

// ---- ADMIN: cộng / trừ gold ----
router.post('/admin/:username/gold', requireAdmin, async (req, res, next) => {
    try {
        const { amount, direction } = req.body || {};
        const n = parseInt(amount, 10);
        if (!Number.isFinite(n) || n <= 0) return res.status(400).json({ error: 'Số Gold không hợp lệ' });
        if (direction !== 'add' && direction !== 'subtract') return res.status(400).json({ error: 'direction phải là add hoặc subtract' });

        const user = await users.getUserByUsername(req.params.username.toLowerCase());
        if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });

        const delta = direction === 'add' ? n : -n;
        const updated = await users.adjustGold(user.id, delta);
        res.json(updated);
    } catch (err) { next(err); }
});

// ---- ADMIN: số liệu tổng quan dashboard ----
router.get('/admin/dashboard-stats', requireAdmin, async (req, res, next) => {
    try {
        const counts = await users.getDashboardCounts();
        const giftcodeCount = await giftcodesDb.countGiftcodes();
        const questionCount = await questionsDb.countQuestions();
        const messageCount = await messagesDb.countMessages();
        const pendingCount = await transactionsDb.countPendingTransactions();
        res.json({
            userCount: counts.user_count,
            totalGold: Number(counts.total_gold),
            giftcodeCount, questionCount, messageCount, pendingCount
        });
    } catch (err) { next(err); }
});

module.exports = router;
