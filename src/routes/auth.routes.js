const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const users = require('../db/users');
const { hashPassword, verifyPassword, signToken } = require('../utils/crypto');

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

router.post('/register', async (req, res, next) => {
    try {
        const { username, password } = req.body || {};
        if (!username || !USERNAME_RE.test(username)) {
            return res.status(400).json({ error: 'Tên tài khoản 3-20 ký tự, chỉ chữ/số/gạch dưới' });
        }
        if (!password || password.length < 6) {
            return res.status(400).json({ error: 'Mật khẩu tối thiểu 6 ký tự' });
        }
        const existing = await users.getUserByUsername(username.toLowerCase());
        if (existing) return res.status(409).json({ error: 'Tài khoản đã tồn tại' });

        const { hash, salt } = hashPassword(password);
        const user = await users.createUser(username.toLowerCase(), hash, salt);
        const token = signToken({ userId: user.id, username: user.username, role: 'player' }, process.env.JWT_SECRET);
        res.status(201).json({ token, user: { username: user.username, gold: user.gold, score: user.score } });
    } catch (err) { next(err); }
});

router.post('/login', async (req, res, next) => {
    try {
        const { username, password } = req.body || {};
        if (!username || !password) return res.status(400).json({ error: 'Thiếu tài khoản hoặc mật khẩu' });

        const user = await users.getUserByUsername(username.toLowerCase());
        if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
            return res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu' });
        }
        const token = signToken({ userId: user.id, username: user.username, role: 'player' }, process.env.JWT_SECRET);
        res.json({ token, user: { username: user.username, gold: user.gold, score: user.score } });
    } catch (err) { next(err); }
});

router.post('/admin/login', async (req, res, next) => {
    try {
        const { password } = req.body || {};
        const expected = process.env.ADMIN_PASSWORD || '';
        const given = typeof password === 'string' ? password : '';
        // Băm SHA-256 trước khi so sánh để 2 chuỗi luôn cùng độ dài cố định (32 byte)
        // -> timingSafeEqual dùng được ngay, không cần tự pad thủ công.
        const givenDigest = crypto.createHash('sha256').update(given).digest();
        const expectedDigest = crypto.createHash('sha256').update(expected).digest();
        const same = expected.length > 0 && crypto.timingSafeEqual(givenDigest, expectedDigest);
        if (!same) {
            return res.status(401).json({ error: 'Sai mật khẩu admin' });
        }
        const token = signToken({ role: 'admin' }, process.env.JWT_SECRET, 60 * 60 * 8); // phiên admin 8 tiếng
        res.json({ token });
    } catch (err) { next(err); }
});

module.exports = router;
