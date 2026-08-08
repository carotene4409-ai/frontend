// Kết nối PostgreSQL dùng chung cho cả app.
// DATABASE_URL lấy từ biến môi trường (Render Postgres cấp sẵn dạng này).
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
});

pool.on('error', (err) => {
    console.error('[db] Lỗi không mong muốn trên client rảnh của pool:', err);
});

module.exports = pool;
