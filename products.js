// api/handlers/products.js
const { db } = require('../../lib/db');

async function list(req, res) {
  const qs       = new URLSearchParams(req.url.split('?')[1] || '');
  const category = qs.get('category');
  const sort     = qs.get('sort') || 'createdAt';
  const order    = qs.get('order') || 'asc';

  let products = db.findAll('products', category ? p => p.category === category : null);
  products.sort((a, b) => {
    const av = a[sort], bv = b[sort];
    return order === 'desc' ? (av < bv ? 1 : -1) : (av > bv ? 1 : -1);
  });

  return res.json({ success: true, data: products, total: products.length });
}

async function get(req, res) {
  const product = db.findById('products', req.params.id);
  if (!product) return res.json({ error: 'Product not found' }, 404);
  return res.json({ success: true, data: product });
}

async function create(req, res) {
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}; } catch {}

  const missing = ['name', 'price', 'category'].filter(f => !body[f]);
  if (missing.length) return res.json({ error: `Missing: ${missing.join(', ')}` }, 400);
  if (isNaN(parseFloat(body.price))) return res.json({ error: 'price must be a number' }, 400);

  const product = db.insert('products', {
    name:     body.name,
    price:    parseFloat(body.price),
    category: body.category,
    stock:    parseInt(body.stock) || 0,
  });

  return res.json({ success: true, data: product }, 201);
}

module.exports = { list, get, create };
