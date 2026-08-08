const express = require('express');
const router = express.Router();
const transactions = require('../db/transactions');
const users = require('../db/users');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const GOLD_PER_VND = 10; // 10 Gold = 1 VNĐ, giữ đúng tỉ lệ hệ thống cũ

// ---- Người chơi: tạo yêu cầu rút tiền ----
router.post('/withdraw', requireAuth, async (req, res, next) => {
    try {
        const { name, phone, method, bankInfo, carrier, goldAmount } = req.body || {};
        const gold = parseInt(goldAmount, 10);
        if (!name || name.trim().length < 3) return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên chính chủ' });
        if (!phone || phone.trim().length < 9) return res.status(400).json({ error: 'Số điện thoại không hợp lệ' });
        if (!method) return res.status(400).json({ error: 'Chọn phương thức nhận tiền' });
        if (!Number.isFinite(gold) || gold <= 0) return res.status(400).json({ error: 'Số Gold không hợp lệ' });

        const result = await transactions.createTransaction({
            userId: req.user.userId, name, phone, method,
            bankInfo: bankInfo || null, carrier: carrier || null,
            gold, vndAmount: Math.floor(gold / GOLD_PER_VND)
        });
        if (result.error === 'BELOW_MINIMUM') return res.status(400).json({ error: `Số Gold rút tối thiểu là ${result.minimum.toLocaleString('vi-VN')} GOLD` });
        if (result.error === 'ALREADY_WITHDRAWN_TODAY') return res.status(409).json({ error: 'Bạn đã rút tiền hôm nay rồi, quay lại vào ngày mai' });
        if (result.error === 'INSUFFICIENT_GOLD') return res.status(400).json({ error: 'Số dư Gold không đủ' });
        if (result.error === 'USER_NOT_FOUND') return res.status(404).json({ error: 'Không tìm thấy tài khoản' });

        res.status(201).json(result);
    } catch (err) { next(err); }
});

// ---- ADMIN: danh sách chờ duyệt ----
router.get('/admin/pending', requireAdmin, async (req, res, next) => {
    try { res.json(await transactions.getPendingTransactions()); } catch (err) { next(err); }
});

// ---- ADMIN: lịch sử giao dịch gần đây ----
router.get('/admin/recent', requireAdmin, async (req, res, next) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 30, 200);
        res.json(await transactions.getRecentTransactions(limit));
    } catch (err) { next(err); }
});

// ---- ADMIN: duyệt / từ chối ----
router.patch('/admin/:id', requireAdmin, async (req, res, next) => {
    try {
        const { status } = req.body || {};
        if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(status)) {
            return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
        }
        const updated = await transactions.resolveTransaction(req.params.id, status);
        if (!updated) return res.status(404).json({ error: 'Không tìm thấy giao dịch' });
        res.json(updated);
    } catch (err) { next(err); }
});

module.exports = router;
