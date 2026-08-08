const pool = require('./pool');

// Trừ phí vào tour đấu trường "Ai Là Vua" — atomic, không cho âm.
async function payArenaFee(userId, fee) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { rows } = await client.query(`SELECT gold FROM users WHERE id = $1 FOR UPDATE`, [userId]);
        if (!rows[0]) { await client.query('ROLLBACK'); return { error: 'USER_NOT_FOUND' }; }
        if (rows[0].gold < fee) { await client.query('ROLLBACK'); return { error: 'INSUFFICIENT_GOLD' }; }
        const { rows: updated } = await client.query(
            `UPDATE users SET gold = gold - $1 WHERE id = $2 RETURNING gold`, [fee, userId]
        );
        await client.query('COMMIT');
        return { newGold: updated[0].gold };
    } catch (err) {
        await client.query('ROLLBACK'); throw err;
    } finally { client.release(); }
}

// Thưởng đúng câu hỏi trong đấu trường: +gold +score, atomic.
async function rewardArenaAnswer(userId, goldReward, scoreReward) {
    const { rows } = await pool.query(
        `UPDATE users SET gold = gold + $1, score = score + $2 WHERE id = $3 RETURNING gold, score`,
        [goldReward, scoreReward, userId]
    );
    return rows[0];
}

// Kéo Búa Bao: kiểm tra đủ cược rồi cộng/trừ atomic theo goldChange (có thể âm/dương/0).
async function applyBetResult(userId, betAmount, goldChange) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { rows } = await client.query(`SELECT gold FROM users WHERE id = $1 FOR UPDATE`, [userId]);
        if (!rows[0]) { await client.query('ROLLBACK'); return { error: 'USER_NOT_FOUND' }; }
        if (rows[0].gold < betAmount) { await client.query('ROLLBACK'); return { error: 'INSUFFICIENT_GOLD' }; }
        const { rows: updated } = await client.query(
            `UPDATE users SET gold = gold + $1 WHERE id = $2 RETURNING gold`, [goldChange, userId]
        );
        await client.query('COMMIT');
        return { newGold: updated[0].gold };
    } catch (err) {
        await client.query('ROLLBACK'); throw err;
    } finally { client.release(); }
}

module.exports = { payArenaFee, rewardArenaAnswer, applyBetResult };
