// api/handlers/analytics.js
const { db } = require('../../lib/db');
const { getLogs } = require('../../middleware/logger');

async function summary(req, res) {
  const users    = db.findAll('users');
  const products = db.findAll('products');
  const logs     = getLogs(200);

  const statusCounts = logs.reduce((acc, l) => {
    const bucket = String(l.status)[0] + 'xx';
    acc[bucket] = (acc[bucket] || 0) + 1;
    return acc;
  }, {});

  const avgDuration = logs.length
    ? Math.round(logs.reduce((s, l) => s + l.duration, 0) / logs.length)
    : 0;

  const endpointCounts = logs.reduce((acc, l) => {
    const base = l.path.split('?')[0].replace(/\/[\w-]{8,}$/, '/:id');
    acc[base] = (acc[base] || 0) + 1;
    return acc;
  }, {});

  return res.json({
    success: true,
    data: {
      users:    { total: users.length,    active: users.filter(u => u.active).length },
      products: { total: products.length, totalValue: products.reduce((s, p) => s + p.price, 0).toFixed(2) },
      requests: {
        total:       logs.length,
        avgDurationMs: avgDuration,
        byStatus:    statusCounts,
        topEndpoints: Object.entries(endpointCounts).sort((a,b) => b[1]-a[1]).slice(0,5),
      },
    },
  });
}

module.exports = { summary };
