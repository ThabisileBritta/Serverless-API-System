// middleware/logger.js
// Structured request logger — outputs JSON lines for log aggregators (Datadog, CloudWatch, etc.)

const logs = []; // In-memory for demo — replace with a proper log sink in production

async function logger(req, res) {
  const start = Date.now();
  const ip = req.headers['x-forwarded-for']?.split(',')[0] ?? 'unknown';

  // Intercept res.end to capture status code after response
  const originalEnd = res.end.bind(res);
  res.end = (...args) => {
    const entry = {
      timestamp: new Date().toISOString(),
      method:    req.method,
      path:      req.url,
      status:    res.statusCode,
      duration:  Date.now() - start,
      ip,
      userAgent: req.headers['user-agent'] ?? '',
    };

    // Write structured log
    console.log(JSON.stringify(entry));
    logs.unshift(entry);
    if (logs.length > 200) logs.pop(); // keep last 200

    return originalEnd(...args);
  };
}

function getLogs(limit = 50) {
  return logs.slice(0, limit);
}

module.exports = { logger, getLogs };
