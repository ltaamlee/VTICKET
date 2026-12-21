const REFRESH_TOKEN_COOKIE = 'refreshToken';

function getCookieOptions(maxAgeMs) {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        path: '/api/v1/auth',
        ...(typeof maxAgeMs === 'number' ? { maxAge: maxAgeMs } : {}),
    };
}

function setRefreshTokenCookie(res, token, ttlSeconds) {
    res.cookie(REFRESH_TOKEN_COOKIE, token, getCookieOptions(ttlSeconds * 1000));
}

function clearRefreshTokenCookie(res) {
    res.clearCookie(REFRESH_TOKEN_COOKIE, getCookieOptions());
}

function getCookieFromRequest(req, name = REFRESH_TOKEN_COOKIE) {
    const cookieHeader = req.headers?.cookie;
    if (!cookieHeader) return null;

    const pairs = cookieHeader.split(';');
    for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx === -1) continue;
        const key = pair.slice(0, idx).trim();
        if (key === name) {
            return decodeURIComponent(pair.slice(idx + 1).trim());
        }
    }
    return null;
}

module.exports = {
    REFRESH_TOKEN_COOKIE,
    setRefreshTokenCookie,
    clearRefreshTokenCookie,
    getCookieFromRequest,
};