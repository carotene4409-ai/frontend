const pool = require('./pool');

const MIN_WITHDRAW_GOLD = 2000000;

// Tạo yêu cầu rút tiền: kiểm tra tối thiểu 2,000,000 Gold, giới hạn 1 lần/ngày,
// đủ số dư, rồi trừ gold (tạm giữ) + ghi giao dịch — tất cả trong 1 DB
// transaction có khoá dòng (FOR UPDATE) để 2 yêu cầu rút bắn gần như đồng
// thời không thể cùng vượt quá số dư thật.
async function createTransaction(t) {
    if (t.gold < MIN_WITHDRAW_GOLD) return { error: 'BELOW_MINIMUM', minimum: MIN_WITHDRAW_GOLD };

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { rows: userRows } = await client.query(`SELECT gold, last_withdraw_date FROM users WHERE id = $1 FOR UPDATE`, [t.userId]);
        if (!userRows[0]) { await client.query('ROLLBACK'); return { error: 'USER_NOT_FOUND' }; }

        const today = new Date().toISOString().slice(0, 10);
        const lastDate = userRows[0].last_withdraw_date ? new Date(userRows[0].last_withdraw_date).toISOString().slice(0, 10) : null;
        if (lastDate === today) { await client.query('ROLLBACK'); return { error: 'ALREADY_WITHDRAWN_TODAY' }; }

        if (userRows[0].gold < t.gold) { await client.query('ROLLBACK'); return { error: 'INSUFFICIENT_GOLD' }; }

        await client.query(`UPDATE users SET gold = gold - $1, last_withdraw_date = $2 WHERE id = $3`, [t.gold, today, t.userId]);
        const { rows } = await client.query(
            `INSERT INTO transactions (user_id, kind, name, phone, method, bank_info, carrier, gold, vnd_amount, status)
             VALUES ($1,'withdraw',$2,$3,$4,$5,$6,$7,$8,'Chờ duyệt')
             RETURNING *`,
            [t.userId, t.name, t.phone, t.method, t.bankInfo || null, t.carrier || null, t.gold, t.vndAmount]
        );
        await client.query('COMMIT');
        return rows[0];
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

async function getPendingTransactions() {
    const { rows } = await pool.query(
        `SELECT tx.*, u.username FROM transactions tx
         JOIN users u ON u.id = tx.user_id
         WHERE tx.status = 'Chờ duyệt'
         ORDER BY tx.created_at ASC`
    );
    return rows;
}

async function getRecentTransactions(limit = 30) {
    const { rows } = await pool.query(
        `SELECT tx.*, u.username FROM transactions tx
         JOIN users u ON u.id = tx.user_id
         ORDER BY tx.created_at DESC LIMIT $1`,
        [limit]
    );
    return rows;
}

async function getTransactionById(id) {
    const { rows } = await pool.query(`SELECT * FROM transactions WHERE id = $1`, [id]);
    return rows[0] || null;
}

async function countPendingTransactions() {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM transactions WHERE status = 'Chờ duyệt'`);
    return rows[0].n;
}

// Duyệt / từ chối — nếu từ chối thì hoàn lại gold đã tạm giữ (escrow) cho user.
// Việc hoàn gold CHỈ xảy ra đúng 1 lần, ở lần đầu tiên chuyển ra khỏi trạng
// thái "Chờ duyệt". Nếu sau đó admin sửa lại trạng thái (vd. để đính chính
// sổ sách) thì chỉ đổi nhãn, không lặp lại việc cộng/trừ gold — tránh
// hoàn tiền 2 lần hoặc trừ tiền 2 lần khi admin bấm qua lại các trạng thái.
async function resolveTransaction(id, status) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { rows } = await client.query(`SELECT * FROM transactions WHERE id = $1 FOR UPDATE`, [id]);
        const tx = rows[0];
        if (!tx) { await client.query('ROLLBACK'); return null; }

        const wasPending = tx.status === 'Chờ duyệt';
        if (wasPending && status === 'Từ chối') {
            await client.query(`UPDATE users SET gold = gold + $1 WHERE id = $2`, [tx.gold, tx.user_id]);
        }
        const { rows: updated } = await client.query(
            `UPDATE transactions SET status = $1, resolved_at = COALESCE(resolved_at, now()) WHERE id = $2 RETURNING *`,
            [status, id]
        );
        await client.query('COMMIT');
        return updated[0];
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { createTransaction, getPendingTransactions, getRecentTransactions, getTransactionById, countPendingTransactions, resolveTransaction };
