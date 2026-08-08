const express = require('express');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const giftcodesRoutes = require('./routes/giftcodes.routes');
const questionsRoutes = require('./routes/questions.routes');
const transactionsRoutes = require('./routes/transactions.routes');
const leaderboardRoutes = require('./routes/leaderboard.routes');
const messagesRoutes = require('./routes/messages.routes');
const rpgRoutes = require('./routes/rpg.routes');
const systemRoutes = require('./routes/system.routes');
const gamesRoutes = require('./routes/games.routes');

function createApp() {
    const app = express();
    app.use(express.json());

    // CORS đơn giản — frontend tĩnh (admin.html, index.html...) thường mở
    // trực tiếp từ 1 domain khác domain API, nên cần bật CORS.
    app.use((req, res, next) => {
        res.header('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
        res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        if (req.method === 'OPTIONS') return res.sendStatus(204);
        next();
    });

    app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

    app.use('/api/auth', authRoutes);
    app.use('/api/users', usersRoutes);
    app.use('/api/giftcodes', giftcodesRoutes);
    app.use('/api/questions', questionsRoutes);
    app.use('/api/transactions', transactionsRoutes);
    app.use('/api/leaderboard', leaderboardRoutes);
    app.use('/api/messages', messagesRoutes);
    app.use('/api/rpg', rpgRoutes);
    app.use('/api/system', systemRoutes);
    app.use('/api/games', gamesRoutes);

    app.use((req, res) => res.status(404).json({ error: 'Không tìm thấy endpoint' }));

    // Middleware xử lý lỗi tập trung — mọi next(err) trong route đều rơi vào đây
    app.use((err, req, res, next) => {
        console.error('[api error]', err);
        res.status(500).json({ error: 'Lỗi server, vui lòng thử lại' });
    });

    return app;
}

module.exports = { createApp };
