// ============================================================
// Băm mật khẩu (scrypt) + ký/giải mã JWT (HMAC-SHA256)
// Chỉ dùng module "crypto" có sẵn trong Node — không cần
// bcrypt / jsonwebtoken, tránh phải compile native module lúc
// deploy lên Render.
// ============================================================
const crypto = require('crypto');

const SCRYPT_KEYLEN = 64;

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
    return { hash, salt };
}

function verifyPassword(password, salt, expectedHash) {
    const hash = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
    const a = Buffer.from(hash, 'hex');
    const b = Buffer.from(expectedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

// ---- JWT tối giản (HMAC-SHA256, thuật toán "HS256") ----
function base64url(input) {
    return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function base64urlToBuffer(input) {
    input = input.replace(/-/g, '+').replace(/_/g, '/');
    while (input.length % 4) input += '=';
    return Buffer.from(input, 'base64');
}

function signToken(payload, secret, expiresInSeconds = 60 * 60 * 24 * 7) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const body = { ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + expiresInSeconds };
    const headerPart = base64url(JSON.stringify(header));
    const bodyPart = base64url(JSON.stringify(body));
    const signature = crypto.createHmac('sha256', secret).update(`${headerPart}.${bodyPart}`).digest();
    const sigPart = base64url(signature);
    return `${headerPart}.${bodyPart}.${sigPart}`;
}

function verifyToken(token, secret) {
    if (typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerPart, bodyPart, sigPart] = parts;
    const expectedSig = base64url(crypto.createHmac('sha256', secret).update(`${headerPart}.${bodyPart}`).digest());
    const a = Buffer.from(sigPart);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    let body;
    try { body = JSON.parse(base64urlToBuffer(bodyPart).toString('utf8')); } catch { return null; }
    if (typeof body.exp === 'number' && Math.floor(Date.now() / 1000) > body.exp) return null; // hết hạn
    return body;
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
