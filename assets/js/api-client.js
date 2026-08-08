/* ============================================================
   VQG API CLIENT — dùng chung cho toàn bộ trang.
   Thay cho việc mỗi trang tự copy-paste code Firebase riêng.
   Đổi API_BASE thành domain Render thật sau khi deploy backend.
   ============================================================ */
const API_BASE = window.VQG_API_BASE || 'http://localhost:3000';

async function apiFetch(method, path, body, { auth = true, admin = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const token = admin ? AdminAuth.getToken() : Auth.getToken();
    if (auth && token) headers['Authorization'] = 'Bearer ' + token;

    let res;
    try {
        res = await fetch(API_BASE + path, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
    } catch (networkErr) {
        const err = new Error('Không kết nối được tới server. Kiểm tra mạng hoặc thử lại sau.');
        err.status = 0;
        throw err;
    }

    let data = null;
    try { data = await res.json(); } catch (e) { /* body rỗng, vd 204 */ }

    if (!res.ok) {
        const err = new Error((data && data.error) || `Lỗi server (${res.status})`);
        err.status = res.status;
        err.data = data;
        throw err;
    }
    return data;
}

/* ---------------- Người chơi ---------------- */
const Auth = {
    TOKEN_KEY: 'vqg_token',
    USER_KEY: 'vqg_user_cache',

    getToken() { return localStorage.getItem(this.TOKEN_KEY); },
    setToken(t) { localStorage.setItem(this.TOKEN_KEY, t); },
    isLoggedIn() { return !!this.getToken(); },

    getCachedUser() {
        try { return JSON.parse(localStorage.getItem(this.USER_KEY)); } catch (e) { return null; }
    },
    setCachedUser(u) { localStorage.setItem(this.USER_KEY, JSON.stringify(u)); },
    currentUsername() {
        const u = this.getCachedUser();
        return u ? u.username : null;
    },

    async register(username, password) {
        const data = await apiFetch('POST', '/api/auth/register', { username, password }, { auth: false });
        this.setToken(data.token);
        this.setCachedUser(data.user);
        return data.user;
    },
    async login(username, password) {
        const data = await apiFetch('POST', '/api/auth/login', { username, password }, { auth: false });
        this.setToken(data.token);
        this.setCachedUser(data.user);
        return data.user;
    },
    logout(redirectTo = 'index.html') {
        localStorage.removeItem(this.TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
        window.location.href = redirectTo;
    },
    // Gọi ở đầu các trang bắt buộc đăng nhập (game.html, game4.html, chat.html...)
    requireLogin(redirectTo = 'index.html') {
        if (!this.isLoggedIn()) { window.location.href = redirectTo; return false; }
        return true;
    },
    // Lấy hồ sơ mới nhất từ server (gold/score có thể đã đổi do admin, giftcode...)
    async refreshProfile() {
        const me = await apiFetch('GET', '/api/users/me');
        this.setCachedUser(me);
        return me;
    }
};

/* ---------------- Admin ---------------- */
const AdminAuth = {
    TOKEN_KEY: 'vqg_admin_token',
    getToken() { return sessionStorage.getItem(this.TOKEN_KEY); },
    setToken(t) { sessionStorage.setItem(this.TOKEN_KEY, t); },
    isLoggedIn() { return !!this.getToken(); },
    logout() { sessionStorage.removeItem(this.TOKEN_KEY); },
    async login(password) {
        const data = await apiFetch('POST', '/api/auth/admin/login', { password }, { auth: false });
        this.setToken(data.token);
        return true;
    }
};
