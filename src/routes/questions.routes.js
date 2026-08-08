const express = require('express');
const router = express.Router();
const questions = require('../db/questions');
const users = require('../db/users');
const pool = require('../db/pool');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const SCORE_PER_CORRECT = 10;

// ---- Người chơi: lấy 1 câu hỏi ngẫu nhiên (KHÔNG kèm đáp án) ----
router.get('/random', requireAuth, async (req, res, next) => {
    try {
        const q = await questions.getRandomQuestionPublic();
        if (!q) return res.status(404).json({ error: 'Server chưa có câu hỏi nào' });
        res.json(q);
    } catch (err) { next(err); }
});

// ---- Người chơi: nộp đáp án, server tự chấm ----
router.post('/:id/answer', requireAuth, async (req, res, next) => {
    try {
        const q = await questions.getQuestionById(req.params.id);
        if (!q) return res.status(404).json({ error: 'Câu hỏi không tồn tại' });
        const given = String((req.body && req.body.answer) || '').toUpperCase();
        const isCorrect = given === q.correct;
        if (isCorrect) {
            await pool.query(`UPDATE users SET score = score + $1 WHERE id = $2`, [SCORE_PER_CORRECT, req.user.userId]);
        }
        res.json({ correct: isCorrect, correctAnswer: q.correct, scoreAwarded: isCorrect ? SCORE_PER_CORRECT : 0 });
    } catch (err) { next(err); }
});

// ---- ADMIN: thêm câu hỏi ----
router.post('/admin', requireAdmin, async (req, res, next) => {
    try {
        const { question, a, b, c, d, correct } = req.body || {};
        if (!question || !a || !b || !c || !d) return res.status(400).json({ error: 'Điền đầy đủ thông tin câu hỏi' });
        if (!['A', 'B', 'C', 'D'].includes(correct)) return res.status(400).json({ error: 'Đáp án đúng phải là A/B/C/D' });
        const created = await questions.createQuestion({ question, a, b, c, d, correct });
        res.status(201).json(created);
    } catch (err) { next(err); }
});

// ---- ADMIN: danh sách đầy đủ (kèm đáp án) ----
router.get('/admin', requireAdmin, async (req, res, next) => {
    try { res.json(await questions.listQuestionsAdmin()); } catch (err) { next(err); }
});

router.delete('/admin/:id', requireAdmin, async (req, res, next) => {
    try { await questions.deleteQuestion(req.params.id); res.json({ ok: true }); } catch (err) { next(err); }
});

router.delete('/admin', requireAdmin, async (req, res, next) => {
    try { await questions.deleteAllQuestions(); res.json({ ok: true }); } catch (err) { next(err); }
});

module.exports = router;
