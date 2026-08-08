const express = require('express');
const router = express.Router();
const users = require('../db/users');
const { requireAdmin } = require('../middleware/auth');

// Xoá toàn bộ tài khoản người chơi — hành động nguy hiểm nhất hệ thống.
// ON DELETE CASCADE trong schema sẽ tự dọn theo transactions / rpg_data /
// giftcode_redemptions / messages.user_id (SET NULL) liên quan.
router.delete('/reset-all-users', requireAdmin, async (req, res, next) => {
    try {
        await users.deleteAllUsers();
        res.json({ ok: true });
    } catch (err) { next(err); }
});

module.exports = router;
