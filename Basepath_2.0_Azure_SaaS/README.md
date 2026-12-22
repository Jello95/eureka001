# Basepath 2.0 — integrated housing SaaS pilot

**Source baseline:** Jello95/basepath, commit `e4d02d0fe9eccbdbb5e6f89fb63165d87111ae80`. This is a modified copy, not a rewrite. The original GitHub repository has not been pushed or otherwise changed.

Basepath combines the original Polygov financial simulator, Veritax program readiness model and Trackstar portfolio / closing-season views with a shared workspace, a guided Academy and an Azure OpenAI assistant.

**This release is a deployment-ready fictional-data prototype, not a certified production system or an official agency tool.** No live Azure account, AI model deployment or real student data was used in testing. Obtain HPD authorization and independent review of IP, workflow assumptions, privacy, security and compliance before institutional or commercial use. Do not enter nonpublic agency, applicant, tenant, financial or medical information.

## Quick start

Use Node.js 22 LTS.

```sh
npm ci
npm run check
npm test
npm run dev
```

Open http://127.0.0.1:4173 in a browser. The guest demo saves locally in the browser. It requires no cloud credentials. To exercise mock pilot features locally, stop the server and run `npm run dev -- --mock-pilot`. This uses an in-memory store that disappears on restart. The mock server binds to loopback and is never deployed. The AI assistant intentionally shows an unavailable message unless actual server-side settings are present.

## Deployment

Follow **AZURE_DEPLOYMENT.md** for exact steps. This repo retains the original Azure Static Web Apps GitHub Actions workflow and updates it to build the managed API. Keep `public/` as the static app location; set `api/` as the API location. Both root and API package lockfiles are included. No Docker, App Service, separate Function App or $29 Developer Support plan is required.

## Features

| Original tool | What is preserved | Integrated additions |
|---|---|---|
| Polygov | Three jurisdictions, property assumptions, modeled tax effects, NOI, debt coverage, financing gaps, chart and scenario table | Name, save, restore and link scenarios to portfolio projects |
| Veritax | NYC/Bay Area eligibility, approval timeline, checklist, financial impact and JSON export | Saved scenarios and linked project context |
| Trackstar | 25 fictional projects, PM portfolio summary, six-month closing season + rollover, tracker, process checklist, forecast, JSON import/export and CSV export | Private cloud portfolio persistence, deep links, optional import of older browser data |
| Basepath Academy | New educational layer using the original modules | Three guided knowledge checks, saved progress and final reflection |
| Basepath AI | New server-side integration | Azure OpenAI v1 Chat Completions, optional saved scenario or non-identifying portfolio summary context, curated official reference directory and server-side daily request limits |

The dashboard shows actual **saved** counts rather than fabricated statistics. Linked scenarios share a project identifier; their financial and regulatory calculations remain the original independent models. Users have separate personal workspaces (no cross-user collaboration, instructor roster, payments, tenant administration or grades). Users must click Save. Updates use conditional blob writes to prevent silent overwrites by a second tab; reload after a conflict. Use exports for backups.

## Code layout

- `public/`: existing static module files; updated dashboard; original home retained as `about.html`.
- `public/shared/`: shared navigation, auth/session UI, workspace sync and dashboard.
- `public/academy/`, `public/assistant/`: new modules.
- `api/workspace/`: authenticated GET/PUT/DELETE endpoint.
- `api/assistant/`: authenticated AI POST endpoint.
- `api/status/`: pilot configuration status.
- `api/lib/`: validation, per-user blob storage, conditional write logic, AI proxy and quota enforcement.
- `scripts/dev-server.js`: local preview and mocked pilot mode (not deployed).
- `tests/`: API and DOM workflow tests.
- `.github/workflows/`: existing Azure deployment workflow, updated.

See **AZURE_DEPLOYMENT.md** and **PILOT_CHECKLIST.md** before publishing.
