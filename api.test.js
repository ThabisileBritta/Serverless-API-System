// tests/api.test.js — lightweight test runner, no dependencies needed
// Run with: node tests/api.test.js

let passed = 0, failed = 0;

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

// ── Mock req/res ─────────────────────────────────────────────────────────────
function mockReq(method, url, headers = {}, body = null) {
  return { method, url, headers: { 'x-forwarded-for': '127.0.0.1', ...headers }, body, params: {}, socket: {} };
}

function mockRes() {
  const res = { statusCode: 200, headers: {} };
  res.status = (code) => { res.statusCode = code; return res; };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.end = (body) => { try { res.body = JSON.parse(body); } catch { res.body = body; } };
  res.json = (data, status = 200) => { res.statusCode = status; res.body = data; };
  return res;
}

// ── Tests ────────────────────────────────────────────────────────────────────
async function runTests() {
  console.log('\n── Auth Middleware ──');
  const { authenticate } = require('../middleware/auth');

  let r = await authenticate(mockReq('GET', '/api/users', {}));
  assert('rejects missing auth header', !r.ok);

  r = await authenticate(mockReq('GET', '/api/users', { authorization: 'Bearer sk_live_abc123' }));
  assert('accepts valid API key', r.ok && r.user.role === 'admin');

  r = await authenticate(mockReq('GET', '/api/users', { authorization: 'Bearer sk_live_invalid' }));
  assert('rejects invalid API key', !r.ok);

  console.log('\n── Rate Limiter ──');
  const { rateLimit } = require('../middleware/rateLimit');
  const req = mockReq('GET', '/api/health', { 'x-forwarded-for': '10.0.0.99' });
  const res = mockRes();
  const result = await rateLimit(req, res);
  assert('passes first request', result !== false);
  assert('sets RateLimit headers', 'X-RateLimit-Limit' in res.headers);

  console.log('\n── DB Helper ──');
  const { db } = require('../lib/db');
  const users = db.findAll('users');
  assert('findAll returns array', Array.isArray(users));
  assert('findAll returns seeded users', users.length >= 3);

  const user = db.findById('users', 'user_001');
  assert('findById finds existing record', user !== null && user.name === 'Alice Dlamini');

  const notFound = db.findById('users', 'does_not_exist');
  assert('findById returns null for missing', notFound === null);

  const inserted = db.insert('users', { name: 'Test User', email: 'test@test.com', role: 'viewer', active: true });
  assert('insert creates record with id', inserted.id && inserted.createdAt);

  const updated = db.update('users', inserted.id, { name: 'Updated User' });
  assert('update modifies record', updated?.name === 'Updated User');

  const deleted = db.delete('users', inserted.id);
  assert('delete removes record', deleted === true);

  const gone = db.findById('users', inserted.id);
  assert('deleted record is gone', gone === null);

  console.log('\n── Users Handler ──');
  const users_handler = require('../api/handlers/users');
  const req2 = mockReq('GET', '/api/users', { authorization: 'Bearer sk_live_abc123' });
  req2.user = { userId: 'user_001', role: 'admin' };
  const res2 = mockRes();
  await users_handler.list(req2, res2);
  assert('GET /api/users returns success', res2.body?.success === true);
  assert('GET /api/users returns data array', Array.isArray(res2.body?.data));

  console.log('\n── Products Handler ──');
  const prod_handler = require('../api/handlers/products');
  const req3 = mockReq('GET', '/api/products');
  const res3 = mockRes();
  await prod_handler.list(req3, res3);
  assert('GET /api/products returns products', res3.body?.success && res3.body?.data?.length >= 3);

  console.log(`\n${'─'.repeat(40)}`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => { console.error('Test runner error:', err); process.exit(1); });
