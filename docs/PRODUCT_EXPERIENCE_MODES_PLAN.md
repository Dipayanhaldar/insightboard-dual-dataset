# InsightBoard VDB — Experience Modes & AI Interoperability Plan

**Status:** Product and implementation plan  
**Baseline reviewed:** `main` at `0d38c1a2ce3b82235fcf4e346def1615d49201f2`  
**Purpose:** Make InsightBoard useful inside AI assistants while simplifying the website for students and everyday users.

## 1. Product direction

InsightBoard should have two complementary surfaces:

1. **AI-native service:** a compatible AI assistant connects to the remote InsightBoard MCP server and invokes data-intelligence tools during a conversation. The user should not need to open the InsightBoard website for each analysis.
2. **InsightBoard workspace:** users who want a visual interface can upload files, inspect charts, configure integrations, and manage API access.

The website is a product surface and account-management console—not a mandatory front door for every analysis.

## 2. What exists in the reviewed repository

| Area | Current implementation | User-facing purpose |
|---|---|---|
| Main visual dashboard | `src/main.jsx` | KPIs, schema-aware charts, filters, search, data table and exports |
| JSON Visualizer | `src/JsonVisualizer.jsx` | Inspect and visualize JSON structures |
| Datasets & INSI | `src/v2/UniversalConnectorHub.jsx` | Demo datasets, file import and connector workflows |
| Retail command center | `src/v2/RetailCommandCenter.jsx` | Retail and shopping-mall analysis |
| AI & Voice Studio | `src/v2/V2Workspace.jsx` | AI summaries, data checks, multilingual voice and saved report history |
| AI provider hub | `src/v2/AIProviderHub.jsx` | Ten BYOK provider integrations plus keyless/local engine options |
| Dataset comparison | `src/v2/DatasetCompare.jsx` | Compare two datasets |
| Usage & quotas | `src/v2/UsageQuotasPanel.jsx` | Monitor configured provider and service usage |
| REST intelligence API | `/api/intelligence/analyze`, `/api/intelligence/ask` | Call the deterministic analytics engine from software |
| Developer API | `/api/v1/intelligence/*` | Authenticated API-key access and usage monitoring |
| Public API sandbox | `/api/v1/sandbox/*` | Limited, unauthenticated API evaluation |
| Remote MCP server | `/api/mcp` | Let compatible AI clients call InsightBoard tools without opening the website |
| OpenAPI | `public/openapi.yaml` | Machine-readable description of the REST API |
| Developer portal | `public/developers.html` | Create/revoke API keys and inspect usage after signing in |
| Python and CLI | `python_backend/`, `docs/PYTHON_SDK.md`, `docs/CLI_GUIDE.md` | Use the analytics engine from Python or a terminal |

### Important current-state distinctions

- The MCP endpoint is documented as remote Streamable HTTP and currently exposes read-only tools. Its supplied records are processed in memory and are not persisted by those tools.
- The MCP connector currently has no authentication. Anyone with the endpoint can invoke its read-only tools, subject to service limits. Do not send confidential or identifiable student records to the public endpoint.
- MCP availability and setup vary by AI product, account, plan, workspace policy and client version. A published MCP endpoint does not automatically appear in every chatbot.
- The public REST sandbox is limited. Full developer REST API access uses an API key generated from an InsightBoard account.
- The ten-provider AI Hub is a separate BYOK capability inside InsightBoard. It is not the same thing as MCP and does not mean all ten providers automatically connect to the MCP server.
- Existing account sign-in is for account-linked capabilities such as report history and developer API-key management. It should not block public read-only MCP analysis.
- This repository review does not prove every provider flow, MCP client setup, or authenticated key journey has passed an end-to-end production test.

## 3. Proposed two-mode experience

Add a clearly visible, animated mode switch in the application header, mirrored in the mobile menu:

- **Standard** — the default experience for students, individuals and everyday analysts.
- **Corporate** — advanced integration and operations workspace for developers, data teams and organisations.

The switch changes navigation and presentation only. It must not silently change user permissions, grant enterprise entitlements, or weaken API authentication.

### Standard mode

Keep the everyday workflow short and obvious:

1. Overview dashboard
2. Upload / paste JSON or CSV
3. JSON Visualizer
4. Ask / analyse data (plain-language prompts)
5. Charts, data-quality checks and dataset comparison
6. Export CSV, Excel and PDF
7. Student-friendly examples and templates
8. Optional AI summaries and voice tools, with clear indication of whether a keyless, local or user-supplied provider is being used
9. Help, privacy and account access

Hide advanced provider configuration, API-key administration, technical telemetry and enterprise integration controls from the primary Standard navigation. Do not delete these features; move them into Corporate mode.

### Corporate mode

Group advanced functions into a small number of clear sections:

1. **Integrations:** MCP connection instructions, REST API, OpenAPI, webhooks and supported data connectors.
2. **AI Providers:** ten-provider BYOK configuration, model selection and provider status.
3. **Developer Access:** API key creation/revocation, scopes, usage, request logs and SDK/CLI guides.
4. **Governance:** quotas, retention, audit events, access controls and security settings.
5. **Reports & Operations:** dual-dataset analysis, advanced comparison, release/health information and enterprise reporting.

Team management, SSO, organisation-level roles, shared workspaces and contractual enterprise controls are future capabilities unless separately implemented and tested.

### Mode-switch behaviour

- Default to Standard for new or signed-out visitors.
- Remember the selected visual mode locally, with an explicit switch available at all times.
- Use a short cross-fade/slide transition and respect `prefers-reduced-motion`.
- Keep the switch keyboard accessible and expose `aria-pressed` or equivalent selected-state semantics.
- Preserve the current dataset, filters, and active analysis when changing modes.
- If a user opens a Corporate-only route while in Standard mode, switch modes and explain why; do not silently discard state.
- Put Sign in / Account in the top-right application header and mobile header, not only at the bottom of a long sidebar.
- Keep a persistent “Connect an AI assistant” entry visible in both modes; it opens a concise MCP setup page, not a forced account-registration flow.

## 4. AI assistant integration — target user journey

### Desired student workflow

1. Student opens ChatGPT or another supported MCP client.
2. Student adds the remote InsightBoard connector once, using the published server URL and the client’s connector settings.
3. Student attaches or supplies a small JSON array in the conversation.
4. Student asks a question in ordinary language.
5. The assistant invokes the relevant InsightBoard MCP tool, receives structured analysis and explains it in the conversation.

The student does not need to visit the InsightBoard website for each request. The first-time connector setup is performed in the AI client, and the exact steps depend on that client.

### MCP tools to prioritise

- `analyze_student_performance`: student-friendly wrapper around dataset analysis, with input validation and clear field guidance.
- `ask_dataset`: answer a question with calculations, source columns, assumptions and evidence.
- `validate_dataset`: report missing values, duplicates, invalid numeric values and outlier candidates.
- `get_visual_blueprint`: recommend chart types and return chart specifications.
- `get_connector_capabilities`: publish supported formats, limits and privacy behaviour.

The existing generic tools already cover much of this functionality. A student-specific tool should be an ergonomic schema/template layer, not a separate analytics engine.

### Student JSON contract

Provide an example that works without exposing student identities:

```json
[
  { "student_id": "S001", "subject": "Mathematics", "marks": 72, "attendance": 91 },
  { "student_id": "S002", "subject": "Mathematics", "marks": 48, "attendance": 76 }
]
```

The assistant should be able to ask InsightBoard to calculate averages, identify low-scoring subjects, compare attendance and marks, flag data-quality issues, and suggest charts. Any educational recommendations must be described as descriptive analysis—not a validated prediction of a student's future.

### Compatibility and trust requirements

- Publish one stable remote MCP endpoint and document the exact supported transport.
- Maintain client-specific setup guides for ChatGPT, Claude, Gemini and other clients only where their current MCP support is confirmed.
- Test discovery, tool invocation, large payload behaviour, error responses and client reconnects.
- Keep the current read-only boundary explicit.
- Add authentication, per-client quotas and abuse controls before exposing private datasets, saved reports or write operations.
- Never place a provider secret or user API key in browser code, prompts, sample JSON or public repository files.

## 5. Website information architecture

**Header:** brand | Standard / Corporate switch | current dataset status | theme | Account / Sign in

**Standard navigation:** Overview · Import Data · JSON Visualizer · Ask & Analyse · Compare · Exports · Help

**Corporate navigation:** Integrations · AI Providers · Developer API · Usage & Governance · Advanced Reports · System Status

The same underlying components should be reused where practical. Do not create duplicate dashboards or separate copies of the analytics engine.

## 6. Implementation phases and acceptance criteria

### Phase 0 — Baseline and safety
- [x] Review current repository structure, README, dashboard navigation, provider hub, MCP server and developer portal.
- [ ] Run a fresh build and full test suite from the feature branch.
- [ ] Confirm the deployed MCP endpoint and every tool using an MCP client, not only a health request.
- [ ] Verify no credentials, tokens or private student data are committed.

### Phase 1 — Information architecture and mode shell
- [ ] Add Standard / Corporate switch to desktop and mobile headers.
- [ ] Define explicit navigation maps for each mode.
- [ ] Move account access to the visible header.
- [ ] Preserve current dashboard state during transitions.
- [ ] Add reduced-motion and keyboard-accessibility support.
- [ ] Test every existing route/tab in both modes.

### Phase 2 — AI-native onboarding
- [ ] Add a first-class “Connect an AI assistant” page.
- [ ] Explain MCP in plain language and provide copyable endpoint details.
- [ ] Add a student-performance JSON example and suggested prompts.
- [ ] Add provider-specific setup guides only after compatibility verification.
- [ ] Add a one-click copy action for the endpoint and example JSON.
- [ ] Test from a real supported AI client with user-supplied JSON.

### Phase 3 — Developer and corporate workspace
- [ ] Group provider BYOK, API keys, OpenAPI, SDK/CLI and usage in Corporate mode.
- [ ] Clearly distinguish user-owned provider keys from InsightBoard API keys.
- [ ] Add scopes and quotas only with backend enforcement and tests.
- [ ] Add organisation/team features only when identity, tenancy and audit requirements are implemented.

### Phase 4 — Standard-mode simplification
- [ ] Remove duplicated entry points and legacy clutter from the primary navigation.
- [ ] Make upload/paste JSON the first-run action.
- [ ] Add sample student datasets and beginner-friendly explanations.
- [ ] Keep advanced tools discoverable through Corporate mode without overwhelming Standard users.

### Phase 5 — Documentation and release
- [ ] Replace the README with a user-first product overview, architecture diagram, feature matrix, screenshots, install instructions and verified integration steps.
- [ ] Keep current-state features separate from planned capabilities.
- [ ] Run CI, build, accessibility checks and browser smoke tests.
- [ ] Open a pull request and merge only after review and successful checks.

## 7. Release gates

Do not call the work complete until all of these are true:

- [ ] Standard mode contains only the everyday workflows and all of them still work.
- [ ] Corporate mode exposes the advanced tools without breaking their current behaviour.
- [ ] Mode switching preserves dataset state and works on desktop/mobile.
- [ ] Sign-in is discoverable from the header.
- [ ] A supported external MCP client can discover tools and analyse caller-supplied JSON without visiting the website for each analysis.
- [ ] No secrets or user-supplied dataset records are logged or committed.
- [ ] README claims match tested production behaviour.

## 8. Non-goals for this release

- Replacing ChatGPT, Claude, Gemini or Grok with an InsightBoard chatbot.
- Requiring students to create an InsightBoard account just to invoke the public read-only MCP tools.
- Claiming universal MCP compatibility across every AI client.
- Providing access to private databases, student records, or saved reports through the public MCP endpoint.
- Treating the visual Corporate mode switch as an enterprise subscription or security boundary.
