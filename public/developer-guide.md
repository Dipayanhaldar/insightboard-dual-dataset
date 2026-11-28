# InsightBoard Developer Platform

InsightBoard is API-first. The REST API is the stable integration surface; the CLI and Python SDK are convenience clients, while the website is the visual workspace and MCP exposes tools to compatible AI clients.

## Quick start

### 1. Try the sandbox (no API key)
The sandbox is public, read-only, limited to 20 requests per hour per process/IP limiter and 500 rows per request. Submitted rows are processed in memory and are not saved.

```bash
curl https://insightboard-v2-bsiu.onrender.com/api/v1/sandbox/analyze
```

Use `GET /api/v1/sandbox/sample` to retrieve the public retail sample, or send your own JSON records:

```bash
curl -X POST https://insightboard-v2-bsiu.onrender.com/api/v1/sandbox/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"Which store has the highest revenue?","records":[{"store":"A","revenue":120},{"store":"B","revenue":90}]}'
```

### 2. Create an API key
1. Open `/developers.html`.
2. Sign in with your InsightBoard account (or create an account in the main app first).
3. Create a named key.
4. Copy it immediately. The full key is shown only once.
5. Store it in an environment variable such as `INSIGHTBOARD_API_KEY`. Never put it in browser JavaScript, a public repository, screenshots or logs.

API key management requires a configured persistent MongoDB connection. Keys are stored as SHA-256 hashes, can be revoked, and are scoped to the account that created them. Maximum: five active keys per account.

### 3. Call the authenticated API

```bash
curl -X POST https://insightboard-v2-bsiu.onrender.com/api/v1/intelligence/analyze \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $INSIGHTBOARD_API_KEY" \
  -d '{"datasetName":"Sales","records":[{"region":"South","revenue":120},{"region":"North","revenue":90},{"region":"South","revenue":150}]}'
```

Ask a question with `POST /api/v1/intelligence/ask` and include `question`, `datasetName`, and `records` in the JSON body. Responses include calculations, source columns, assumptions and evidence.

## Endpoints

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/v1/sandbox/sample` | None | Public sample rows |
| POST | `/api/v1/sandbox/analyze` | None | Try analysis with up to 500 rows |
| POST | `/api/v1/sandbox/ask` | None | Try questions with up to 500 rows |
| POST | `/api/v1/intelligence/analyze` | API key | Full dataset analysis (up to engine limits) |
| POST | `/api/v1/intelligence/ask` | API key | Ask a dataset question |
| GET | `/api/developer/keys` | User session | List your keys (masked) |
| POST | `/api/developer/keys` | User session | Create a key (raw key returned once) |
| DELETE | `/api/developer/keys/:id` | User session | Revoke a key |
| GET | `/api/developer/usage` | User session | 30-day usage totals and latest 50 requests |

Send API credentials in `X-API-Key`. Do not send them as URL query parameters. User-session routes use `Authorization: Bearer <account-token>`.

## Error model

Errors are JSON with an `error` message; authentication failures may include a stable `code`.

- `400`: invalid request body, unsupported or empty data.
- `401`: missing, invalid or revoked API key; or expired user session.
- `409`: active-key limit reached.
- `429`: rate limit reached.
- `503`: persistent key store unavailable or sandbox sample unavailable.
- `404`: unknown endpoint or key identifier.

## CLI

The CLI currently runs from a checkout of this repository; it is not yet published as a pip package.

```bash
git clone https://github.com/Dipayanhaldar/insightboard-dual-dataset.git
cd insightboard-dual-dataset
python -m venv .venv
# Windows PowerShell:
.venv\\Scripts\\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r python_backend/requirements.txt
python -m python_backend.cli ./path/to/sales.csv
python -m python_backend.cli ./path/to/sales.csv "What is the average revenue?"
```

Supported file formats: CSV, TSV, JSON and XLSX. XLSX support requires `openpyxl` (included in the Python requirements file).

## Python SDK

From the repository root:

```python
from python_backend.insightboard import analyze, ask

rows = [
    {"region": "South", "revenue": 120},
    {"region": "North", "revenue": 90},
    {"region": "South", "revenue": 150},
]
report = analyze(rows, dataset_name="Sales")
answer = ask(rows, "What is the average revenue?", dataset_name="Sales")
print(report["quality"])
print(answer["answer"])
```

The Python SDK is a local, standard-library analysis implementation. It does not currently call the hosted REST API automatically.

## Usage and limits

- Authenticated developer API: a route-level limit of 600 requests/hour, plus the general API perimeter limit of 180 requests per 15 minutes. Limits are currently process-local and may vary by deployment configuration.
- Sandbox: 20 requests/hour through its public limiter; maximum 500 records per request.
- API usage dashboard shows 30-day totals, average duration and the latest 50 request events.
- Usage events are retained for 30 days.
- Maximum five active API keys per account.
- The key-management and usage features require MongoDB persistence. If the database is unavailable, these routes return 503 rather than creating keys that would disappear on restart.

## Security and privacy

- Raw API keys are returned only once; only SHA-256 hashes are stored.
- Revoke compromised keys immediately.
- Never commit `.env`, API keys, JWT secrets, provider keys or database credentials.
- Use server-side environment variables for production integrations.
- Dataset records submitted to the intelligence endpoints are analyzed in memory and are not persisted by these routes.
- Do not put private customer data into the public sandbox.
- The current request counter is server-side telemetry, not a billing system or contractual SLA.

## Method limits

The analysis engine is deterministic. Correlation is not causation. Outlier flags are candidates, not proof of fraud. The descriptive decision split is not a trained predictive model. Review the assumptions and evidence returned with every result.
