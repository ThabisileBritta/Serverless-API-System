# Serverless API System

A production-ready REST API built for serverless deployment (Vercel / Netlify / AWS Lambda), with authentication, rate limiting, structured logging, and a full interactive API explorer.

**[Live Demo — API Explorer](https://your-api.vercel.app)** · [Report Issue](https://github.com/yourusername/serverless-api/issues)

---

## Architecture

```
serverless-api/
├── api/
│   ├── index.js              # Main router — Vercel serverless entry point
│   └── handlers/
│       ├── users.js          # Full CRUD: list, get, create, update, delete
│       ├── products.js       # List, get, create with sorting & filtering
│       └── analytics.js      # Request stats, user counts, endpoint metrics
├── middleware/
│   ├── auth.js               # API key + JWT Bearer token authentication
│   ├── rateLimit.js          # Sliding window rate limiter (100 req/min/IP)
│   └── logger.js             # Structured JSON request logger
├── lib/
│   └── db.js                 # In-memory data store with CRUD helpers
├── public/
│   └── index.html            # Interactive API Explorer UI
├── tests/
│   └── api.test.js           # 16-test suite, zero dependencies
├── vercel.json
└── package.json
```

---

## Endpoints

### Public (no auth required)
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Health check with version and timestamp |
| `GET` | `/api/products` | List all products with sort & filter |
| `GET` | `/api/products/:id` | Get a single product |

### Protected (Bearer API key required)
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/users` | List users (paginated, filterable by role) |
| `GET` | `/api/users/:id` | Get a single user |
| `POST` | `/api/users` | Create a user (admin only) |
| `PUT` | `/api/users/:id` | Update a user |
| `DELETE` | `/api/users/:id` | Delete a user (admin only) |
| `GET` | `/api/analytics` | Request stats and system metrics |

---

## Authentication

All protected routes require a `Bearer` token in the `Authorization` header:

```bash
curl https://your-api.vercel.app/api/users \
  -H "Authorization: Bearer sk_live_abc123"
```

**Demo API keys:**
| Key | Role | Access |
|-----|------|--------|
| `sk_test_demo` | viewer | Read-only |
| `sk_live_xyz789` | editor | Read + write |
| `sk_live_abc123` | admin | Full access |

---

## Example requests

```bash
# Health check
curl https://your-api.vercel.app/api/health

# List users (paginated)
curl https://your-api.vercel.app/api/users?page=1&limit=5 \
  -H "Authorization: Bearer sk_live_abc123"

# Create a user
curl -X POST https://your-api.vercel.app/api/users \
  -H "Authorization: Bearer sk_live_abc123" \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","role":"editor"}'

# Get analytics
curl https://your-api.vercel.app/api/analytics \
  -H "Authorization: Bearer sk_live_abc123"
```

---

## Middleware pipeline

Every request passes through this chain before reaching a handler:

```
Request → CORS headers → Logger → Rate Limiter → Auth (protected routes) → Handler → Response
```

**Rate limiting:** 100 requests per minute per IP. Returns `429 Too Many Requests` with `Retry-After` when exceeded. Uses a sliding window algorithm — swap the in-memory store for Redis for multi-instance deployments.

**Logging:** Structured JSON logs output to stdout, compatible with Datadog, CloudWatch, and any log aggregator.

---

## Running locally

```bash
# Clone
git clone https://github.com/yourusername/serverless-api.git
cd serverless-api

# No dependencies to install — zero external packages
# Run tests
node tests/api.test.js

# Serve the API explorer (any static server)
npx serve public/

# Or with Vercel CLI
npm i -g vercel
vercel dev
```

---

## Deploying to Vercel

```bash
npm i -g vercel
vercel         # preview deployment
vercel --prod  # production deployment
```

Vercel reads `vercel.json` and routes all `/api/*` traffic to `api/index.js` as a serverless function.

---

## Tech decisions

**Zero external dependencies** — The entire API, middleware stack, and test suite run on Node.js built-ins only. No Express, no jsonwebtoken, no test framework. This makes cold starts fast and the codebase easy to audit.

**In-memory store → swap for real DB** — `lib/db.js` is a thin abstraction. Replace `store` operations with `await prisma.user.findMany()` or `await supabase.from('users').select('*')` and the handlers need zero changes.

**Sliding window rate limiter** — More accurate than fixed windows (no burst at window reset). For horizontal scaling, replace the `Map` store with Redis using `ioredis`.

**Role-based access** — Auth middleware returns a `user` object with a `role` field. Handlers check `req.user.role` for fine-grained control without a heavy permissions library.

---

## License

MIT
