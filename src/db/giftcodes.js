const pool = require('./pool');

async function createGiftcode(code, gold, usageLimit, creator) {
    const { rows } = await pool.query(
        `INSERT INTO giftcodes (code, gold, usage_limit, used_count, creator)
         VALUES ($1, $2, $3, 0, $4) RETURNING *`,
        [code, gold, usageLimit, creator]
    );
    return rows[0];
}

async function listGiftcodes() {
    const { rows } = await pool.query(`SELECT * FROM giftcodes ORDER BY created_at DESC`);
    return rows;
}

async function deleteGiftcode(code) {
    await pool.query(`DELETE FROM giftcodes WHERE code = $1`, [code]);
}

async function countGiftcodes() {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM giftcodes`);
    return rows[0].n;
}

// Đổi giftcode: kiểm tra tồn tại, còn lượt, chưa từng đổi (unique constraint),
// cộng gold — toàn bộ atomic trong 1 DB transaction có khoá dòng.
async function redeemGiftcode(code, userId) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { rows: codeRows } = await client.query(`SELECT * FROM giftcodes WHERE code = $1 FOR UPDATE`, [code]);
        const gc = codeRows[0];
        if (!gc) { await client.query('ROLLBACK'); return { error: 'NOT_FOUND' }; }
        if (gc.usage_limit !== 0 && gc.used_count >= gc.usage_limit) {
            await client.query('ROLLBACK'); return { error: 'LIMIT_REACHED' };
        }
        const { rows: dupRows } = await client.query(
            `SELECT id FROM giftcode_redemptions WHERE code = $1 AND user_id = $2`, [code, userId]
        );
        if (dupRows[0]) { await client.query('ROLLBACK'); return { error: 'ALREADY_REDEEMED' }; }

        await client.query(
            `INSERT INTO giftcode_redemptions (code, user_id) VALUES ($1, $2)`, [code, userId]
        );
        await client.query(`UPDATE giftcodes SET used_count = used_count + 1 WHERE code = $1`, [code]);
        const { rows: userRows } = await client.query(
            `UPDATE users SET gold = gold + $1 WHERE id = $2 RETURNING gold`, [gc.gold, userId]
        );
        await client.query('COMMIT');
        return { gold: gc.gold, newBalance: userRows[0].gold };
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { createGiftcode, listGiftcodes, deleteGiftcode, countGiftcodes, redeemGiftcode };
