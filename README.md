<!--
  InsightBoard VDB — repository overview
  Keep feature claims aligned with tested code and the deployed service.
-->

<div align="center">

# InsightBoard VDB

### Explainable data intelligence for dashboards, developers and AI assistants.

**Turn JSON and CSV records into evidence-backed analysis, data-quality checks and visualisation plans — directly in a workspace or through a compatible AI assistant.**

[![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/AI_Connector-MCP-6C5CE7)](docs/MCP_CONNECTOR.md)
[![OpenAPI](https://img.shields.io/badge/API-OpenAPI_3.1-85EA2D?logo=swagger&logoColor=black)](public/openapi.yaml)
[![License](https://img.shields.io/badge/License-See_repository-lightgrey)](LICENSE)

[**Open InsightBoard**](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/) ·
[**Try Developer Sandbox**](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/developers.html#sandbox) ·
[**MCP Setup Guide**](docs/MCP_CONNECTOR.md) ·
[**API Documentation**](public/developer-guide.md)

</div>

---

## What is InsightBoard?

InsightBoard VDB is a data-intelligence platform. It accepts structured records, profiles the data, calculates useful metrics, detects quality issues, answers dataset questions and recommends visualisations.

Use it in either of two ways:

- **Visual workspace:** open the website to upload data, explore dashboards, compare datasets and export reports.
- **AI assistant integration:** connect a compatible MCP client to the remote InsightBoard server. The assistant can call InsightBoard tools during a conversation, so the user does not need to open the website for each analysis.

InsightBoard is not a replacement for ChatGPT, Claude, Gemini or Grok. It provides specialist data-analysis tools that a compatible AI assistant can call.

## Choose how to use it

<table>
<tr>
<td width="50%" valign="top">

### For students and everyday users

- Upload or inspect JSON and CSV data.
- Explore automatically generated charts and KPIs.
- Check missing values, duplicates and unusual values.
- Compare datasets and export reports.
- Ask an AI assistant to analyse a small JSON dataset through the MCP connector, where supported.
- Use student-oriented examples and prompts.

**Start:** [Open the visual workspace](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/)

</td>
<td width="50%" valign="top">

### For developers and organisations

- Connect applications through the REST API.
- Discover API operations through OpenAPI 3.1.
- Manage API keys and inspect usage.
- Use the Python SDK or command-line interface.
- Connect compatible AI clients through MCP.
- Configure supported AI providers in the AI & Voice Studio.

**Start:** [Open the Developer Portal](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/developers.html)

</td>
</tr>
</table>

> **Product direction:** the repository includes a proposed Standard / Corporate mode separation to simplify navigation. The mode-switch redesign is documented in [Product Experience Modes Plan](docs/PRODUCT_EXPERIENCE_MODES_PLAN.md); it should not be mistaken for an already released UI feature.

## AI assistant integration — use InsightBoard without opening its website

InsightBoard exposes a remote **Model Context Protocol (MCP)** server over Streamable HTTP:

```text
https://insightboard-v2-bsiu.onrender.com/api/mcp
```

A compatible AI client can connect to this endpoint and discover the available tools. Once connected, a user can provide JSON records in the AI conversation and ask the assistant to invoke InsightBoard's analysis tools.

### Example student dataset

```json
[
  { "student_id": "S001", "subject": "Mathematics", "marks": 72, "attendance": 91 },
  { "student_id": "S002", "subject": "Mathematics", "marks": 48, "attendance": 76 },
  { "student_id": "S003", "subject": "Science", "marks": 85, "attendance": 94 }
]
```

Example prompts:

- "Analyse these student marks and calculate the average by subject."
- "Identify missing values, duplicates and unusual marks."
- "Compare attendance with marks. Explain the calculation and limitations."
- "Recommend charts that would help a teacher understand this dataset."
- "Which subjects have the lowest average scores? Show the evidence."

### Available MCP tools

| Tool | What it does |
|---|---|
| `get_connector_capabilities` | Lists tools, supported inputs, limits and privacy behaviour |
| `analyze_dataset` | Runs INSI analytics on JSON records supplied in the request |
| `analyze_sample_mall_dataset` | Analyses the built-in public retail sample |
| `ask_dataset` | Answers a natural-language dataset question with calculations and evidence |
| `validate_dataset` | Checks missing values, duplicates, invalid numeric values and outlier candidates |
| `get_visual_blueprint` | Returns chart recommendations, relationships and descriptive decision splits |

### Important MCP limitations

- MCP is not automatically available in every AI product. Connector support, account eligibility and setup steps vary by client.
- Users configure the connector once in a supported AI client; they do not need to visit InsightBoard for every analysis.
- The current MCP endpoint is documented as read-only and unauthenticated. Anyone who knows the endpoint can invoke its tools, subject to service limits.
- Submitted MCP records are processed in memory by the tools and are not persisted by those tools. Do not send confidential, identifiable or sensitive student information to the public endpoint.
- Current MCP limits and behaviour are documented in [docs/MCP_CONNECTOR.md](docs/MCP_CONNECTOR.md).
- The MCP connector is separate from the ten-provider BYOK AI Hub inside the InsightBoard website.

## Product capabilities

| Area | Capabilities |
|---|---|
| Visual dashboard | Dynamic JSON/CSV ingestion, schema detection, KPIs, filters, search, charts and record explorer |
| JSON Visualizer | Inspect JSON structure and view data visually |
| Universal Connector Hub | Demo datasets, file ingestion, schema mapping and connector workflows |
| INSI operator | Natural-language commands, voice interaction and dashboard automation |
| Intelligence Engine | Dataset profiling, numeric statistics, IQR outlier candidates, Pearson correlations, data-quality checks and descriptive decision splits |
| AI & Voice Studio | AI summaries, multilingual experience, voice tools and provider configuration |
| AI provider hub | Ten BYOK providers plus keyless/local engine options, subject to each provider's availability and terms |
| Dataset comparison | Compare record counts, schemas, numeric metrics and category distributions |
| Reports and exports | CSV, Excel and PDF exports |
| Developer platform | REST API, OpenAPI 3.1, API key management, usage metrics, Python SDK and CLI |
| MCP integration | Remote AI-tool interface for compatible assistants |
| PWA / mobile packaging | PWA support and repository workflows for Windows/Android packaging |

### Ten BYOK AI providers

The AI Provider Hub contains integrations for:

1. OpenAI
2. Anthropic Claude
3. Google Gemini
4. xAI Grok
5. Mistral AI
6. DeepSeek
7. Groq
8. Cohere
9. OpenRouter
10. Together AI

BYOK means **Bring Your Own Key**: the user supplies a provider credential for that provider's service. A provider API key is different from an InsightBoard developer API key. Never place either credential in public frontend code or commit it to Git.

The hub also lists keyless and browser-local engine options. Actual availability, limits and pricing are controlled by the relevant provider or runtime; verify before relying on a specific option.

## Architecture

```mermaid
flowchart TD
    U[User] --> W[InsightBoard visual workspace]
    U --> A[Compatible AI assistant]
    A --> M[Remote MCP server]
    D[Developer application] --> R[REST API]
    W --> E[INSI and Intelligence Engine]
    M --> E
    R --> E
    E --> O[Structured results and evidence]
    O --> W
    O --> A
    O --> D
    W --> X[Charts, tables and exports]
```

**Core principle:** the analytics engine is shared. The website, REST API and MCP server are different ways to access the same data-intelligence capabilities.

## REST API and OpenAPI

- **Developer Portal:** [API keys and usage dashboard](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/developers.html)
- **Developer Guide:** [Quick start, endpoints, authentication and limits](public/developer-guide.md)
- **OpenAPI 3.1:** [Machine-readable API specification](public/openapi.yaml)
- **CLI Guide:** [Command-line usage](docs/CLI_GUIDE.md)
- **Python SDK:** [Python usage and examples](docs/PYTHON_SDK.md)

The public sandbox can be tried without an account and has restricted limits. Account-linked API key creation and management require signing in to the Developer Portal. The website is the key-management interface; the REST API itself is served by the backend.

## Intelligence Engine

The deterministic analytics engine provides:

- Dataset profiling and numeric summaries.
- Missing-value and duplicate checks.
- IQR-based outlier candidates.
- Pearson numeric correlations.
- Natural-language question answering with calculation, source columns, assumptions and evidence.
- Chart specifications and descriptive decision splits.

Interfaces:

- Website: AI & Voice Studio → Intelligence Engine.
- REST: `POST /api/intelligence/analyze` and `POST /api/intelligence/ask`.
- Developer REST API: `/api/v1/intelligence/*` (API key required).
- MCP: `/api/mcp`.
- Python: `from python_backend.insightboard import analyze, ask`.
- CLI: `python -m python_backend.cli ./dataset.csv`.

**Interpretation limits:** correlation does not establish causation. The quality score is heuristic. A descriptive decision split is not a validated predictive model. The engine does not replace professional judgement.

## Run locally

### Requirements

- Node.js 22 or newer.
- npm.
- Python 3 for Python backend checks and SDK/CLI workflows.

### Install and start

```bash
git clone https://github.com/Dipayanhaldar/insightboard-dual-dataset.git
cd insightboard-dual-dataset
npm install
npm run dev
```

The Express server serves the application and API. Review `.env.example` and `server/.env.example` for optional configuration. Do not commit local `.env` files or credentials.

### Validate

```bash
npm run check:server
npm run check:python
npm test
npm run build
npm run check:pwa
npm run check:pwa:build
```

## Repository map

| Path | Purpose |
|---|---|
| `src/main.jsx` | Main dashboard shell and navigation |
| `src/JsonVisualizer.jsx` | JSON visualizer |
| `src/v2/` | Workspace modules, provider hub, connector hub and INSI operator |
| `src/intelligence/engine.js` | Deterministic intelligence engine |
| `server/index.js` | Express API, authentication, REST and MCP transport |
| `server/mcpServer.js` | MCP tool definitions |
| `python_backend/` | Python SDK, CLI and analysis helpers |
| `public/developers.html` | Developer Portal |
| `public/openapi.yaml` | OpenAPI specification |
| `docs/` | Architecture, setup and product documentation |

## Product roadmap

The next product-design focus is to make the experience simpler without removing capability:

- **Standard mode:** dashboard, upload/paste JSON, student-friendly analysis, visualisations and exports.
- **Corporate mode:** MCP/REST integrations, provider configuration, API keys, usage, quotas and governance.
- A visible mode switch should preserve the active dataset and be accessible on desktop and mobile.
- AI-client-specific MCP setup instructions should be tested and maintained separately.
- Student-focused MCP prompts and sample JSON should make the external-assistant workflow easy to understand.

See the detailed [Standard / Corporate Experience Plan](docs/PRODUCT_EXPERIENCE_MODES_PLAN.md).

## Security and privacy

- Never commit API keys, passwords, tokens, database connection strings or private datasets.
- Use server-side environment variables for production secrets.
- The public MCP connector is currently read-only and unauthenticated; do not send confidential or identifiable records.
- Use account API keys for authenticated developer REST access. Keys are displayed once and stored as hashes.
- Review [SECURITY.md](SECURITY.md) before reporting a vulnerability.
- Read the current endpoint limits and data-handling details in the relevant API and MCP documentation.

## Project links

<div align="center">

[**Live Workspace**](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/) ·
[**Developer Portal**](https://insightboard-dual-dataset-dipayan-haldar.vercel.app/developers.html) ·
[**MCP Guide**](docs/MCP_CONNECTOR.md) ·
[**OpenAPI Spec**](public/openapi.yaml) ·
[**Product Plan**](docs/PRODUCT_EXPERIENCE_MODES_PLAN.md) ·
[**Issue Tracker**](https://github.com/Dipayanhaldar/insightboard-dual-dataset/issues)

</div>

---

<div align="center">
<sub>InsightBoard VDB — structured data in, explainable intelligence out.</sub>
</div>
