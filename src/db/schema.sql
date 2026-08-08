-- ============================================================
-- VƯƠNG QUỐC GOLD — SCHEMA POSTGRESQL
-- Thay thế hoàn toàn cây JSON Firebase bằng bảng quan hệ thật.
-- Chạy 1 lần khi khởi tạo database: psql $DATABASE_URL -f schema.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
    id                  SERIAL PRIMARY KEY,
    username            VARCHAR(32) UNIQUE NOT NULL,
    password_hash       TEXT NOT NULL,          -- scrypt qua crypto built-in, KHÔNG dùng bcrypt
    password_salt       TEXT NOT NULL,
    gold                BIGINT NOT NULL DEFAULT 100 CHECK (gold >= 0),
    score               INT NOT NULL DEFAULT 0,
    last_withdraw_date  DATE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_users_score ON users (score DESC);

CREATE TABLE IF NOT EXISTS transactions (
    id                  SERIAL PRIMARY KEY,
    user_id             INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind                VARCHAR(10) NOT NULL DEFAULT 'withdraw' CHECK (kind IN ('withdraw','deposit')),
    name                VARCHAR(100),
    phone               VARCHAR(20),
    method              VARCHAR(20),             -- 'Ngân hàng' | 'Thẻ cào'
    bank_info           TEXT,
    carrier             VARCHAR(20),
    gold                BIGINT NOT NULL,
    vnd_amount          BIGINT,
    status              VARCHAR(20) NOT NULL DEFAULT 'Chờ duyệt' CHECK (status IN ('Chờ duyệt','Đã duyệt','Từ chối')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at         TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_tx_status ON transactions (status);
CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions (user_id);

CREATE TABLE IF NOT EXISTS giftcodes (
    code                VARCHAR(40) PRIMARY KEY,
    gold                BIGINT NOT NULL CHECK (gold > 0),
    usage_limit         INT NOT NULL DEFAULT 1,      -- 0 = vô hạn
    used_count          INT NOT NULL DEFAULT 0,
    creator             VARCHAR(32),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS giftcode_redemptions (
    id                  SERIAL PRIMARY KEY,
    code                VARCHAR(40) NOT NULL REFERENCES giftcodes(code) ON DELETE CASCADE,
    user_id             INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    redeemed_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (code, user_id)          -- chặn 1 người dùng đổi 1 mã 2 lần
);

CREATE TABLE IF NOT EXISTS questions (
    id                  SERIAL PRIMARY KEY,
    question            TEXT NOT NULL,
    option_a            TEXT NOT NULL,
    option_b            TEXT NOT NULL,
    option_c            TEXT NOT NULL,
    option_d            TEXT NOT NULL,
    correct             CHAR(1) NOT NULL CHECK (correct IN ('A','B','C','D')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
    id                  SERIAL PRIMARY KEY,
    user_id             INT REFERENCES users(id) ON DELETE SET NULL,
    username            VARCHAR(32) NOT NULL,        -- lưu kèm tên để tin nhắn cũ vẫn hiển thị được sau khi xoá user
    text                TEXT NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages (created_at DESC);

CREATE TABLE IF NOT EXISTS rpg_data (
    user_id             INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    level               INT NOT NULL DEFAULT 1,
    exp                 INT NOT NULL DEFAULT 0,
    kills               INT NOT NULL DEFAULT 0,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
