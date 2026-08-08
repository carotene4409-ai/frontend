const pool = require('./pool');

async function createMessage(userId, username, text) {
    const { rows } = await pool.query(
        `INSERT INTO messages (user_id, username, text) VALUES ($1,$2,$3) RETURNING *`,
        [userId, username, text]
    );
    return rows[0];
}

async function getRecentMessages(limit = 50) {
    const { rows } = await pool.query(
        `SELECT * FROM (
            SELECT id, username, text, created_at FROM messages ORDER BY created_at DESC LIMIT $1
         ) sub ORDER BY created_at ASC`,
        [limit]
    );
    return rows;
}

async function deleteAllMessages() {
    await pool.query(`DELETE FROM messages`);
}

async function countMessages() {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM messages`);
    return rows[0].n;
}

module.exports = { createMessage, getRecentMessages, deleteAllMessages, countMessages };
