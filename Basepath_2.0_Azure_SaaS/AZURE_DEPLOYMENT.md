# Deploy Basepath 2.0 on Microsoft Azure

## Architecture and estimated budget

```
Browser ── HTTPS ── Azure Static Web Apps (public/)
                    ├── built-in Microsoft sign-in + invited pilot role
                    └── /api/* ── managed Azure Functions (api/)
                                  ├── private Azure Blob Storage
                                  └── Azure OpenAI (optional)
```

The least expensive path is to use the existing Static Web Apps resource. Use Free for a small nonproduction demonstration (no SLA); use Standard for an institutional pilot where the plan's production features are needed. No separate web server or Azure Developer Support is required.

Indicative low-usage monthly planning budget (USD, not a price quote or enforced cap):

| Item | Free-tier development | Pilot with Standard |
| --- | ---: | ---: |
| Static Web Apps / managed APIs | $0 within plan limits | Check regional Standard price (roughly $9–10) |
| Private Blob Storage (LRS, low usage) | $1–3 | $1–3 |
| Azure OpenAI (optional, tightly limited traffic) | $0 without model; budget $5–20 with model | Budget $5–20 |
| Basic monitoring | $0–5 | $0–5 |
| Total planning estimate | $1–28 | $15–38 |

Actual costs depend on region, chosen model, tokens, storage transactions, retention, logs, bandwidth and taxes. Set Azure budgets and alerts; budgets are notifications, **not hard caps**. AI calls are additionally limited to 10 per invited user and 40 globally per UTC day by default, with a 700-output-token cap. This is an application-specific quota, not an Azure invoice cap. No model or cloud resource is automatically created by the zip.

## 1. Prepare your repository

1. Back up the original GitHub repository (create a branch or tag). Extract this ZIP into a new folder.
2. Create a branch, e.g. `basepath-v2-pilot`, in `Jello95/basepath`.
3. Copy **all** the extracted files directly into the repository root, including hidden `.github/` and `.gitignore`. Do not upload the ZIP itself as a repository file or put the entire extracted folder inside another folder.
4. Inspect the diff, especially `.github/workflows/azure-static-web-apps-white-wave-0f5eb0310.yml`. The workflow continues to use the existing GitHub Actions secret `AZURE_STATIC_WEB_APPS_API_TOKEN_WHITE_WAVE_0F5EB0310`. Do not delete or paste this secret into a public repo.
5. Install Node 22, then run `npm ci && npm run check && npm test`. Optionally run `npm run dev`.
6. Commit the source and open a pull request. Use a test Static Web App rather than relying on PR staging environments for sensitive data. Only merge to `main` when ready: your existing workflow will deploy to Azure automatically (if the original secret is still configured). If you do not want to change the live public URL yet, create a separate test SWA resource/repo and use its deployment token instead.

Deployment settings (already supplied in the workflow):

```yaml
app_location: "public"
api_location: "api"
output_location: ""
skip_app_build: true
```

Managed Node API runtime is declared as `node:22` in `public/staticwebapp.config.json`. The frontend requires no build. Azure builds and installs API dependencies from `api/package.json` / lockfile. API routes are part of the same Static Web App (not separately publicly exposed functions). The API relies on SWA's managed authentication boundary.

## 2. Retain your Azure subscription

If you are on a time-limited trial, check its expiry and upgrade to pay-as-you-go as needed to prevent site interruption. Do not confuse a hosting plan change with the optional $29/month Azure Developer Support subscription. No support subscription is required by this code.

## 3. Create a private storage container

In Azure Portal:

1. Create a new **Storage account** dedicated to Basepath (General-purpose v2, Standard performance, LRS redundancy). Select a region appropriate for your app and data requirements.
2. Set **Allow Blob anonymous access** Disabled, **Secure transfer required** Enabled, minimum TLS 1.2 or later, and **Allow storage account key access** Enabled for this specific pilot implementation. The storage public endpoint must be reachable from the SWA-managed API; it does **not** grant anonymous access. If your governance requires private networking or keyless access, use an independently secured Functions backend and managed identity instead; that is outside this release.
3. Under Data storage → Containers, create container `basepath-private` with private access (no anonymous access).
4. Under Security + networking → Access keys, obtain one connection string. Keep it secret: it grants access to the entire dedicated account. Use only in the backend, never in GitHub source, public JavaScript or email.
5. Set a storage lifecycle policy suitable for your retention needs (e.g. delete objects with prefix filter `basepath-private/quota/` older than 7 days; do **not** delete workspaces unless intended). Decide deliberately whether Blob soft delete/versioning is required. These can retain deleted data and incur cost; document your retention and purge policy.
6. Rotate the access key if exposed. Use a dedicated account to limit impact. For real production, prefer keyless managed identity.

## 4. Add Static Web App backend settings

Open your Static Web Apps resource → **Configuration / Environment variables** (label varies) → Application settings for the intended environment. Add:

| Setting | Value | Required |
| --- | --- | --- |
| `BASEPATH_STORAGE_CONNECTION_STRING` | Exact connection string from your dedicated private storage account | Yes for cloud saves |
| `BASEPATH_STORAGE_CONTAINER` | `basepath-private` | Optional (default shown) |
| `BASEPATH_AI_ENDPOINT` | e.g. `https://your-resource.openai.azure.com` (resource root; no path) | For AI |
| `BASEPATH_AI_KEY` | Azure OpenAI resource API key | For AI |
| `BASEPATH_AI_DEPLOYMENT` | Actual deployed chat-completions model **deployment name** | For AI |
| `BASEPATH_AI_USER_DAILY_LIMIT` | `10` | Optional |
| `BASEPATH_AI_GLOBAL_DAILY_LIMIT` | `40` | Optional |

These are server-side settings. Do not put them in the repository or deployment YAML. Set separately for each environment that needs cloud features. The site loads without these settings in guest demo mode; an authenticated pilot sees a clear unavailable message when storage is missing. A missing AI configuration disables AI without affecting the other modules.

## 5. Invite a private pilot account

The static demo and educational modules are public if your SWA is public; saved cloud data and AI are restricted by the `pilot` custom role. The managed API revalidates the injected principal and checks this role on every request. Do not link this API as a standalone public Functions host: the authentication boundary relies on SWA.

In Azure Portal → your Static Web App → **Role management**:

1. Choose Invite; use Microsoft Entra ID / the provider supported by your environment (the default sign-in button uses Microsoft/AAD).
2. Enter the pilot user's email and specify custom role `pilot`, then generate and send the role invitation URL to that intended user.
3. Accept the invitation using the matching identity and sign in via the site's Pilot sign in link. Sign out and back in if role changes have not yet propagated.
4. Verify an invited account sees "Private pilot workspace"; a signed-in non-pilot sees "demo only". An anonymous browser cannot read or write the API.
5. If you want a completely private trial, add site-wide access restrictions in SWA if your plan supports them or protect static routes with an appropriate allow-role policy, and test sign-in flows. Do not assume the public demo itself is private.

Each user has a private blob keyed by a SHA-256 hash of their SWA identity provider and user ID. The principal does not come from a user-supplied JSON field. Never add an API route that accepts arbitrary user IDs or relaxes its pilot gate.

## 6. Optional Azure OpenAI setup

1. In Azure AI Foundry / Azure OpenAI, create an Azure OpenAI resource (subject to subscription, regional and quota availability), then deploy a low-cost chat-completions model supporting the v1 API and `max_completion_tokens` (e.g. a supported mini chat model).
2. Copy the resource endpoint, deployment name and key to the backend settings above. The API calls `POST /openai/v1/chat/completions` with the deployment name as the model, using the resource key only on the server.
3. Set quotas as above and configure cost alerts for the AI resource. The API reserves both per-user and global quota before each upstream attempt, so even failures can consume the allowance; requests reset on UTC date change. Adjust allowances only after assessing cost.
4. In the assistant, choose an optional saved scenario or project and ask a short question. The context is limited to numeric assumptions, flags or aggregates. The question itself is sent to Azure AI; never include confidential data.
5. The assistant uses a small curated reference directory, not live document retrieval or RAG. It can refer to official starting points, and labels the links accordingly. It is not a source of authoritative/current legal, underwriting or eligibility decisions. Future RAG would require dated authoritative documents, retrieval/evaluation, citation verification and additional controls.

## 7. Live smoke test after deployment

- Open the dashboard in a private browser: verify 25-project demo is available in Trackstar, all three existing modules load, and no pilot API data can be retrieved when logged out.
- Sign in with an invited test account, save a fictional portfolio, save a Polygov scenario and a Veritax scenario linked to the portfolio project, complete an Academy knowledge check.
- Reload and sign in from a second device/browser: check data comes back. Open each saved record from Overview.
- Use a second invited account: check that it starts with no saved records. Verify stale writes from two tabs return a conflict, rather than overwriting.
- If configured, ask the AI a fictional question, confirm answer and verify AI reference disclaimer. Test simulated invalid input, quota errors, and missing configuration.
- Export your workspace, then delete the test workspace. Confirm the UI shows no stored data. Storage lifecycle/versioning controls any physical retention.
- Review Azure cost metrics and logs, verify storage denies anonymous access, and check actual Azure Function response headers, application health and role management.
- Review accessibility and visual layout on mobile/desktop in actual browsers. The local automated tests are DOM-level, not a full visual QA audit.

## Official documentation

- Static Web Apps build config: https://learn.microsoft.com/azure/static-web-apps/build-configuration
- Managed API integrations: https://learn.microsoft.com/azure/static-web-apps/apis-functions
- SWA configuration: https://learn.microsoft.com/azure/static-web-apps/configuration
- SWA user identity information: https://learn.microsoft.com/azure/static-web-apps/user-information
- SWA backend application settings: https://learn.microsoft.com/azure/static-web-apps/application-settings
- Azure OpenAI v1: https://learn.microsoft.com/azure/ai-foundry/foundry-models/how-to/use-chat-completions
