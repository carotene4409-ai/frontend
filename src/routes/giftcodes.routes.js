const express = require('express');
const router = express.Router();
const giftcodes = require('../db/giftcodes');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// ---- Người chơi đổi giftcode ----
router.post('/redeem', requireAuth, async (req, res, next) => {
    try {
        const code = String((req.body && req.body.code) || '').trim().toUpperCase();
        if (!code) return res.status(400).json({ error: 'Thiếu mã giftcode' });

        const result = await giftcodes.redeemGiftcode(code, req.user.userId);
        if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Giftcode không tồn tại' });
        if (result.error === 'LIMIT_REACHED') return res.status(409).json({ error: 'Giftcode đã hết lượt sử dụng' });
        if (result.error === 'ALREADY_REDEEMED') return res.status(409).json({ error: 'Bạn đã dùng giftcode này rồi' });

        res.json({ message: `Nhận ${result.gold.toLocaleString('vi-VN')} Gold thành công`, gold: result.gold, newBalance: result.newBalance });
    } catch (err) { next(err); }
});

// ---- ADMIN: tạo giftcode ----
router.post('/admin', requireAdmin, async (req, res, next) => {
    try {
        const code = String((req.body && req.body.code) || '').trim().toUpperCase();
        const gold = parseInt(req.body && req.body.gold, 10);
        const usageLimit = parseInt(req.body && req.body.usageLimit, 10);
        if (code.length < 3) return res.status(400).json({ error: 'Mã code tối thiểu 3 ký tự' });
        if (!Number.isFinite(gold) || gold <= 0) return res.status(400).json({ error: 'Gold thưởng không hợp lệ' });
        if (!Number.isFinite(usageLimit) || usageLimit < 0) return res.status(400).json({ error: 'Lượt dùng không hợp lệ' });

        const created = await giftcodes.createGiftcode(code, gold, usageLimit, 'Admin');
        res.status(201).json(created);
    } catch (err) {
        if (err.code === '23505') return res.status(409).json({ error: 'Mã giftcode đã tồn tại' }); // unique_violation
        next(err);
    }
});

// ---- ADMIN: danh sách ----
router.get('/admin', requireAdmin, async (req, res, next) => {
    try { res.json(await giftcodes.listGiftcodes()); } catch (err) { next(err); }
});

// ---- ADMIN: xoá ----
router.delete('/admin/:code', requireAdmin, async (req, res, next) => {
    try {
        await giftcodes.deleteGiftcode(req.params.code.toUpperCase());
        res.json({ ok: true });
    } catch (err) { next(err); }
});

module.exports = router;
