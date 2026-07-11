# VisMatch Load Tests

Artillery-based load testing suite for VisMatch API.

## ⚠️ IMPORTANT

**Never run these tests against production without explicit approval.**
Always target a staging environment. Tests that call Groq, Pusher, or LiveKit will incur real costs.

## Structure

```
load-tests/
  scenarios/          # Individual test scenarios
    01-health.yml     # Health check & ping baseline
    02-feed.yml       # Feed API (read-heavy)
    03-auth.yml       # Login flow (write, rate-limited)
    04-likes.yml      # Likes / swipes
    05-chat.yml       # Messages (write + Pusher)
    06-notifications.yml
    07-gifts.yml
    08-wallet.yml
    09-bots.yml       # ⚠️ Calls Groq — costs money
    10-websocket.yml  # Pusher WebSocket stress
  data/
    users.csv         # Test credentials (fill before running)
  reports/            # Output directory for Artillery reports
  run-smoke.yml       # Quick sanity check (100 VU, 60s)
  run-load.yml        # Full load test (1000 VU)
  run-stress.yml      # Stress test (ramp to breaking point)
```

## Prerequisites

```bash
# Artillery is installed globally or via npx
npx artillery version

# Set your staging URL
export TARGET_URL=https://staging.vismatch.ru

# Fill in test user credentials
cp load-tests/data/users.csv.example load-tests/data/users.csv
# Edit users.csv with valid test accounts
```

## Running Tests

### 1. Smoke test (safe, ~2 min)
```bash
npx artillery run load-tests/run-smoke.yml --target https://staging.vismatch.ru
```

### 2. Feed load test (no auth needed)
```bash
npx artillery run load-tests/scenarios/02-feed.yml --target https://staging.vismatch.ru
```

### 3. Full load test (requires test users in data/users.csv)
```bash
npx artillery run load-tests/run-load.yml --target https://staging.vismatch.ru --output load-tests/reports/load-$(date +%Y%m%d).json
npx artillery report load-tests/reports/load-$(date +%Y%m%d).json
```

### 4. Stress test (ramps to 1000 concurrent)
```bash
npx artillery run load-tests/run-stress.yml --target https://staging.vismatch.ru
```

### 5. Bot stress test (⚠️ COSTS MONEY — Groq API calls)
```bash
# Only run with explicit approval and on staging
npx artillery run load-tests/scenarios/09-bots.yml --target https://staging.vismatch.ru
```

## Key Metrics to Watch

| Metric | Target | Alert |
|--------|--------|-------|
| p50 response | < 200ms | > 500ms |
| p95 response | < 800ms | > 2000ms |
| p99 response | < 2000ms | > 5000ms |
| Error rate | < 1% | > 5% |
| Feed p95 | < 500ms | > 1000ms |
| Chat p95 | < 300ms | > 800ms |
| Rate limit 429 | Expected under load | Alert if > 20% |

## Interpreting Results

- **HTTP 429** on auth endpoints = rate limiter working correctly
- **HTTP 401** = cookie not carried properly (check session setup)
- **HTTP 500** = server error (check logs)
- **ECONNREFUSED** = server overloaded or crashed
- **timeout** = p99 exceeded Artillery's default 10s timeout
