// middleware/rateLimit.js
// In-memory sliding window rate limiter
// For multi-instance deployments, swap the store for Redis (ioredis)

const store = new Map(); // ip -> [timestamp, ...]

const WINDOW_MS  = 60 * 1000; // 1 minute
const MAX_REQ    = 100;        // requests per window per IP

/**
 * rateLimit — rejects requests over the threshold with 429
 */
async function rateLimit(req, res) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] ?? req.socket?.remoteAddress ?? 'unknown';
  const now = Date.now();

  if (!store.has(ip)) store.set(ip, []);
  const timestamps = store.get(ip).filter(t => now - t < WINDOW_MS);
  timestamps.push(now);
  store.set(ip, timestamps);

  const remaining = Math.max(0, MAX_REQ - timestamps.length);
  const resetAt   = Math.ceil((timestamps[0] + WINDOW_MS) / 1000);

  res.setHeader('X-RateLimit-Limit',     MAX_REQ);
  res.setHeader('X-RateLimit-Remaining', remaining);
  res.setHeader('X-RateLimit-Reset',     resetAt);

  if (timestamps.length > MAX_REQ) {
    res.json({
      error: 'Too Many Requests',
      retryAfter: Math.ceil((timestamps[0] + WINDOW_MS - now) / 1000)
    }, 429);
    return false;
  }

  // Prune old entries every 500 requests to prevent memory leak
  if (store.size > 500) {
    for (const [k, v] of store) {
      if (v.every(t => now - t > WINDOW_MS)) store.delete(k);
    }
  }

  return true;
}

module.exports = { rateLimit };
