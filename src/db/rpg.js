const pool = require('./pool');

async function getRpgData(userId) {
    const { rows } = await pool.query(`SELECT * FROM rpg_data WHERE user_id = $1`, [userId]);
    return rows[0] || { user_id: userId, level: 1, exp: 0, kills: 0 };
}

async function saveRpgData(userId, { level, exp, kills }) {
    const { rows } = await pool.query(
        `INSERT INTO rpg_data (user_id, level, exp, kills, updated_at)
         VALUES ($1,$2,$3,$4, now())
         ON CONFLICT (user_id) DO UPDATE SET level=$2, exp=$3, kills=$4, updated_at=now()
         RETURNING *`,
        [userId, level, exp, kills]
    );
    return rows[0];
}

module.exports = { getRpgData, saveRpgData };
