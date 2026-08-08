require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const { attachChatSocket } = require('./sockets/chatSocket');

const REQUIRED_ENV = ['DATABASE_URL', 'JWT_SECRET', 'ADMIN_PASSWORD'];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
    console.error(`[server] Thiếu biến môi trường bắt buộc: ${missing.join(', ')}`);
    console.error('[server] Xem file .env.example để biết cách cấu hình.');
    process.exit(1);
}

const app = createApp();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: process.env.CORS_ORIGIN || '*' }
});
attachChatSocket(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`[server] Vương Quốc Gold API đang chạy tại cổng ${PORT}`);
});
