// Serverless API — main router
// Works with Vercel, Netlify Functions, or AWS Lambda

const { authenticate } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { logger } = require('../middleware/logger');
const usersHandler = require('./handlers/users');
const productsHandler = require('./handlers/products');
const analyticsHandler = require('./handlers/analytics');

/**
 * Route map: method + path pattern → handler function
 */
const routes = [
  { method: 'GET',    pattern: /^\/api\/users$/,           handler: usersHandler.list },
  { method: 'GET',    pattern: /^\/api\/users\/(\w+)$/,    handler: usersHandler.get },
  { method: 'POST',   pattern: /^\/api\/users$/,           handler: usersHandler.create },
  { method: 'PUT',    pattern: /^\/api\/users\/(\w+)$/,    handler: usersHandler.update },
  { method: 'DELETE', pattern: /^\/api\/users\/(\w+)$/,    handler: usersHandler.remove },

  { method: 'GET',    pattern: /^\/api\/products$/,        handler: productsHandler.list },
  { method: 'GET',    pattern: /^\/api\/products\/(\w+)$/, handler: productsHandler.get },
  { method: 'POST',   pattern: /^\/api\/products$/,        handler: productsHandler.create },

  { method: 'GET',    pattern: /^\/api\/analytics$/,       handler: analyticsHandler.summary },
  { method: 'GET',    pattern: /^\/api\/health$/,          handler: healthCheck },
];

function healthCheck(req, res) {
  return res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
}

/**
 * Main handler — exported as a Vercel serverless function
 */
module.exports = async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  // Attach helpers
  res.json = (data, status = 200) => {
    res.setHeader('Content-Type', 'application/json');
    res.status(status).end(JSON.stringify(data));
  };

  try {
    // Middleware chain
    await logger(req, res);
    await rateLimit(req, res);

    const url = req.url.split('?')[0];
    const matched = routes.find(r => r.method === req.method && r.pattern.test(url));

    if (!matched) {
      return res.json({ error: 'Not found', path: url, method: req.method }, 404);
    }

    // Protected routes require auth
    const publicRoutes = [/^\/api\/health$/, /^\/api\/products$/];
    const isPublic = publicRoutes.some(p => p.test(url));
    if (!isPublic) {
      const authResult = await authenticate(req, res);
      if (!authResult.ok) return res.json({ error: authResult.error }, 401);
      req.user = authResult.user;
    }

    // Extract URL params
    const match = url.match(matched.pattern);
    req.params = match ? { id: match[1] } : {};

    await matched.handler(req, res);
  } catch (err) {
    console.error('[API Error]', err);
    res.json({ error: 'Internal server error', message: err.message }, 500);
  }
};
