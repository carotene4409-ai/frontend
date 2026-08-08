const { verifyToken } = require('../utils/crypto');

function getTokenFromHeader(req) {
    const h = req.headers['authorization'];
    if (!h || !h.startsWith('Bearer ')) return null;
    return h.slice(7);
}

// Bắt buộc đăng nhập người chơi. Gắn req.user = { userId, username }
function requireAuth(req, res, next) {
    const token = getTokenFromHeader(req);
    const payload = token && verifyToken(token, process.env.JWT_SECRET);
    if (!payload || !payload.userId) {
        return res.status(401).json({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn' });
    }
    req.user = { userId: payload.userId, username: payload.username };
    next();
}

// Bắt buộc quyền admin. Gắn req.admin = true
function requireAdmin(req, res, next) {
    const token = getTokenFromHeader(req);
    const payload = token && verifyToken(token, process.env.JWT_SECRET);
    if (!payload || payload.role !== 'admin') {
        return res.status(403).json({ error: 'Không có quyền admin' });
    }
    req.admin = true;
    next();
}

module.exports = { requireAuth, requireAdmin };
