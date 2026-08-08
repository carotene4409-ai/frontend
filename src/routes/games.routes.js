const express = require('express');
const router = express.Router();
const games = require('../db/games');
const questions = require('../db/questions');
const { requireAuth } = require('../middleware/auth');

const KING_ENTRY_FEE = 1000;
const KING_GOLD_REWARD = 50;
const KING_SCORE_REWARD = 5;

// ---- "Ai Là Vua": trả phí vào đấu trường ----
router.post('/king/join', requireAuth, async (req, res, next) => {
    try {
        const result = await games.payArenaFee(req.user.userId, KING_ENTRY_FEE);
        if (result.error === 'INSUFFICIENT_GOLD') {
            return res.status(400).json({ error: `Cần ${KING_ENTRY_FEE.toLocaleString('vi-VN')} Gold để vào đấu trường` });
        }
        res.json({ newGold: result.newGold });
    } catch (err) { next(err); }
});

// ---- "Ai Là Vua": nộp đáp án trong đấu trường (thưởng gold + score nếu đúng) ----
router.post('/king/answer', requireAuth, async (req, res, next) => {
    try {
        const q = await questions.getQuestionById(req.body && req.body.questionId);
        if (!q) return res.status(404).json({ error: 'Câu hỏi không tồn tại' });
        const given = String((req.body && req.body.answer) || '').toUpperCase();
        const isCorrect = given === q.correct;

        if (!isCorrect) {
            return res.json({ correct: false, correctAnswer: q.correct, goldAwarded: 0, scoreAwarded: 0 });
        }
        const updated = await games.rewardArenaAnswer(req.user.userId, KING_GOLD_REWARD, KING_SCORE_REWARD);
        res.json({ correct: true, correctAnswer: q.correct, goldAwarded: KING_GOLD_REWARD, scoreAwarded: KING_SCORE_REWARD, newGold: updated.gold, newScore: updated.score });
    } catch (err) { next(err); }
});

// ---- "Kéo Búa Bao": chơi 1 ván cược, server tự tính kết quả (không tin client) ----
const MOVES = ['👊', '✋', '✌️'];
const WIN_RATE = 33, DRAW_RATE = 33; // phần còn lại là thua
const WINNING_MOVE = { '👊': '✌️', '✋': '👊', '✌️': '✋' }; // player đi X, bot đi Y thì player thắng
const LOSING_MOVE = { '👊': '✋', '✋': '✌️', '✌️': '👊' };

router.post('/rps/play', requireAuth, async (req, res, next) => {
    try {
        const move = req.body && req.body.move;
        const bet = parseInt(req.body && req.body.betAmount, 10);
        if (!MOVES.includes(move)) return res.status(400).json({ error: 'Nước đi không hợp lệ' });
        if (!Number.isFinite(bet) || bet <= 0) return res.status(400).json({ error: 'Số Gold cược không hợp lệ' });

        const rand = Math.random() * 100;
        const outcome = rand < WIN_RATE ? 'win' : rand < WIN_RATE + DRAW_RATE ? 'draw' : 'lose';
        const botMove = outcome === 'win' ? WINNING_MOVE[move] : outcome === 'draw' ? move : LOSING_MOVE[move];
        const goldChange = outcome === 'win' ? bet : outcome === 'draw' ? 0 : -bet;

        const result = await games.applyBetResult(req.user.userId, bet, goldChange);
        if (result.error === 'INSUFFICIENT_GOLD') return res.status(400).json({ error: 'Không đủ Gold để cược' });

        res.json({ botMove, outcome, goldChange, newGold: result.newGold });
    } catch (err) { next(err); }
});

module.exports = router;
