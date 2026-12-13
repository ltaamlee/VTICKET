const { getRedisClient } = require('../config/redis');

const KEY_PREFIX = 'rt';
// Fallback in-memory store when Redis is not configured in local dev
const memoryStore = new Map();

function buildKey(userId, jti) {
  return `${KEY_PREFIX}:${userId}:${jti}`;
}

function cleanupExpiredMemoryKey(key) {
  const entry = memoryStore.get(key);
  if (entry && entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry;
}

class RefreshTokenService {
  /**
   * Store refresh token identifier in Redis (or memory fallback) with TTL
   */
  async store(userId, jti, ttlSeconds) {
    const key = buildKey(userId, jti);
    const redis = getRedisClient();

    if (redis) {
      await redis.set(key, '1', 'EX', ttlSeconds);
      return;
    }

    memoryStore.set(key, {
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  /**
   * Check whether a refresh token is still active (not revoked or expired)
   */
  async exists(userId, jti) {
    const key = buildKey(userId, jti);
    const redis = getRedisClient();

    if (redis) {
      const value = await redis.get(key);
      return value === '1';
    }

    return Boolean(cleanupExpiredMemoryKey(key));
  }

  /**
   * Revoke a single refresh token (used on logout or token rotation)
   */
  async revoke(userId, jti) {
    const key = buildKey(userId, jti);
    const redis = getRedisClient();

    if (redis) {
      await redis.del(key);
      return;
    }

    memoryStore.delete(key);
  }

  /**
   * Revoke all active refresh tokens for a user (e.g. password reset/change)
   */
  async revokeAllForUser(userId) {
    const pattern = `${KEY_PREFIX}:${userId}:*`;
    const redis = getRedisClient();

    if (redis) {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) {
          await redis.del(...keys);
        }
      } while (cursor !== '0');
      return;
    }

    const prefix = `${KEY_PREFIX}:${userId}:`;
    for (const key of memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        memoryStore.delete(key);
      }
    }
  }
}

module.exports = new RefreshTokenService();

