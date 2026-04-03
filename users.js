// api/handlers/users.js
const { db } = require('../../lib/db');

function paginate(arr, page = 1, limit = 10) {
  const start = (page - 1) * limit;
  return { data: arr.slice(start, start + limit), total: arr.length, page, limit, pages: Math.ceil(arr.length / limit) };
}

function validate(body, required) {
  const missing = required.filter(f => !body[f]);
  return missing.length ? `Missing required fields: ${missing.join(', ')}` : null;
}

/** GET /api/users */
async function list(req, res) {
  const qs = new URLSearchParams(req.url.split('?')[1] || '');
  const page  = parseInt(qs.get('page')  || '1');
  const limit = parseInt(qs.get('limit') || '10');
  const role  = qs.get('role');

  let users = db.findAll('users', role ? u => u.role === role : null);
  // Never expose passwords in a real system
  users = users.map(({ password, ...u }) => u);

  return res.json({ success: true, ...paginate(users, page, limit) });
}

/** GET /api/users/:id */
async function get(req, res) {
  const user = db.findById('users', req.params.id);
  if (!user) return res.json({ error: 'User not found' }, 404);
  const { password, ...safe } = user;
  return res.json({ success: true, data: safe });
}

/** POST /api/users */
async function create(req, res) {
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}; } catch {}

  const err = validate(body, ['name', 'email']);
  if (err) return res.json({ error: err }, 400);

  const exists = db.findAll('users', u => u.email === body.email);
  if (exists.length) return res.json({ error: 'Email already in use' }, 409);

  const user = db.insert('users', {
    name:   body.name,
    email:  body.email,
    role:   body.role || 'viewer',
    active: true,
  });

  return res.json({ success: true, data: user }, 201);
}

/** PUT /api/users/:id */
async function update(req, res) {
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}; } catch {}

  const updated = db.update('users', req.params.id, body);
  if (!updated) return res.json({ error: 'User not found' }, 404);
  return res.json({ success: true, data: updated });
}

/** DELETE /api/users/:id */
async function remove(req, res) {
  // Prevent deleting yourself
  if (req.user?.userId === req.params.id) {
    return res.json({ error: 'Cannot delete your own account' }, 400);
  }
  const deleted = db.delete('users', req.params.id);
  if (!deleted) return res.json({ error: 'User not found' }, 404);
  return res.json({ success: true, message: 'User deleted' });
}

module.exports = { list, get, create, update, remove };
