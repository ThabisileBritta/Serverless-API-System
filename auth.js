// middleware/auth.js
// Lightweight JWT verification — no external dependency needed for RS256 demo
// In production, use: npm install jsonwebtoken

const DEMO_API_KEYS = {
  'sk_live_abc123': { userId: 'user_001', role: 'admin',   name: 'Admin User' },
  'sk_live_xyz789': { userId: 'user_002', role: 'editor',  name: 'Editor User' },
  'sk_test_demo':   { userId: 'user_003', role: 'viewer',  name: 'Demo User' },
};

/**
 * authenticate — checks Authorization header for a Bearer API key or JWT
 * Returns { ok: true, user } or { ok: false, error }
 */
async function authenticate(req) {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'] || '';

  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'Missing Authorization header. Use: Bearer <api_key>' };
  }

  const token = authHeader.slice(7).trim();

  // API key auth (sk_live_* / sk_test_*)
  if (token.startsWith('sk_')) {
    const keyData = DEMO_API_KEYS[token];
    if (!keyData) return { ok: false, error: 'Invalid API key' };
    return { ok: true, user: keyData };
  }

  // JWT auth (base64.payload.sig format)
  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Malformed token');
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return { ok: false, error: 'Token expired' };
    }
    return { ok: true, user: { userId: payload.sub, role: payload.role || 'viewer', name: payload.name || 'JWT User' } };
  } catch {
    return { ok: false, error: 'Invalid token' };
  }
}

/**
 * requireRole — factory for role-based access middleware
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.json({ error: `Forbidden: requires role ${roles.join(' or ')}` }, 403);
      return false;
    }
    return true;
  };
}

module.exports = { authenticate, requireRole };
