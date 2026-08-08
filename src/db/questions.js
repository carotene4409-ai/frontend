const pool = require('./pool');

async function createQuestion(q) {
    const { rows } = await pool.query(
        `INSERT INTO questions (question, option_a, option_b, option_c, option_d, correct)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [q.question, q.a, q.b, q.c, q.d, q.correct]
    );
    return rows[0];
}

// Dành cho ADMIN — có kèm đáp án đúng
async function listQuestionsAdmin() {
    const { rows } = await pool.query(`SELECT * FROM questions ORDER BY created_at DESC`);
    return rows;
}

// Dành cho NGƯỜI CHƠI — random 1 câu, KHÔNG trả đáp án đúng
// (bản Firebase cũ gửi cả object có "correct" xuống client — người chơi
// mở DevTools là thấy đáp án; giờ server tự chấm nên không lộ nữa)
async function getRandomQuestionPublic() {
    const { rows } = await pool.query(
        `SELECT id, question, option_a, option_b, option_c, option_d
         FROM questions ORDER BY random() LIMIT 1`
    );
    return rows[0] || null;
}

async function getQuestionById(id) {
    const { rows } = await pool.query(`SELECT * FROM questions WHERE id = $1`, [id]);
    return rows[0] || null;
}

async function deleteQuestion(id) {
    await pool.query(`DELETE FROM questions WHERE id = $1`, [id]);
}

async function deleteAllQuestions() {
    await pool.query(`DELETE FROM questions`);
}

async function countQuestions() {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM questions`);
    return rows[0].n;
}

module.exports = {
    createQuestion, listQuestionsAdmin, getRandomQuestionPublic,
    getQuestionById, deleteQuestion, deleteAllQuestions, countQuestions
};
