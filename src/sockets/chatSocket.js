const { verifyToken } = require('../utils/crypto');
const messages = require('../db/messages');

// Thay cho db.ref('messages').on('value', ...) của Firebase:
// client kết nối socket, gửi sự kiện "chat:send", server lưu DB rồi
// phát "chat:new" cho MỌI client đang kết nối (kể cả người vừa gửi).
function attachChatSocket(io) {
    const chatNsp = io.of('/chat');

    chatNsp.use((socket, next) => {
        const token = socket.handshake.auth && socket.handshake.auth.token;
        const payload = token && verifyToken(token, process.env.JWT_SECRET);
        if (!payload || !payload.userId) return next(new Error('unauthorized'));
        socket.user = { userId: payload.userId, username: payload.username };
        next();
    });

    chatNsp.on('connection', (socket) => {
        socket.on('chat:send', async (data) => {
            try {
                const text = String((data && data.text) || '').trim().slice(0, 500);
                if (!text) return;
                const saved = await messages.createMessage(socket.user.userId, socket.user.username, text);
                chatNsp.emit('chat:new', { id: saved.id, username: saved.username, text: saved.text, createdAt: saved.created_at });
            } catch (err) {
                socket.emit('chat:error', { error: 'Không gửi được tin nhắn' });
            }
        });
    });

    return chatNsp;
}

module.exports = { attachChatSocket };
