const pool = require('./pool');

async function createUser(username, passwordHash, passwordSalt) {
    const { rows } = await pool.query(
        `INSERT INTO users (username, password_hash, password_salt, gold, score)
         VALUES ($1, $2, $3, 100, 0)
         RETURNING id, username, gold, score, created_at`,
        [username, passwordHash, passwordSalt]
    );
    return rows[0];
}

async function getUserByUsername(username) {
    const { rows } = await pool.query(
        `SELECT id, username, password_hash, password_salt, gold, score, last_withdraw_date, created_at
         FROM users WHERE username = $1`,
        [username]
    );
    return rows[0] || null;
}

async function getUserById(id) {
    const { rows } = await pool.query(
        `SELECT id, username, gold, score, last_withdraw_date, created_at
         FROM users WHERE id = $1`,
        [id]
    );
    return rows[0] || null;
}

// delta có thể âm (trừ gold); GREATEST(0, ...) đảm bảo không bao giờ âm
async function adjustGold(userId, delta) {
    const { rows } = await pool.query(
        `UPDATE users SET gold = GREATEST(0, gold + $1) WHERE id = $2
         RETURNING id, username, gold`,
        [delta, userId]
    );
    return rows[0] || null;
}

async function setLastWithdrawDate(userId, dateStr) {
    await pool.query(`UPDATE users SET last_withdraw_date = $1 WHERE id = $2`, [dateStr, userId]);
}

async function getDashboardCounts() {
    const { rows } = await pool.query(
        `SELECT COUNT(*)::int AS user_count, COALESCE(SUM(gold),0)::bigint AS total_gold FROM users`
    );
    return rows[0];
}

async function getTopScores(limit = 10) {
    const { rows } = await pool.query(
        `SELECT username, score FROM users ORDER BY score DESC LIMIT $1`,
        [limit]
    );
    return rows;
}

async function resetAllScores() {
    await pool.query(`UPDATE users SET score = 0`);
}

async function deleteAllUsers() {
    await pool.query(`DELETE FROM users`);
}

module.exports = {
    createUser, getUserByUsername, getUserById, adjustGold,
    setLastWithdrawDate, getDashboardCounts, getTopScores,
    resetAllScores, deleteAllUsers
};
