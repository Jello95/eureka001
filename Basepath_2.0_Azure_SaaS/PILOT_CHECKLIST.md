# Release notes and pilot checklist

## Delivered

- Source baseline copied from the public Jello95/basepath repository.
- Existing model logic, dashboards, timing assumptions, original HTML tool interfaces and export formats retained. Minor UI, import validation and persistence changes are documented in code.
- New unified dashboard, cross-module project links, private per-account workspaces, self-guided Academy and Azure OpenAI integration.
- Azure SWA managed Functions API, private Blob storage adapter, server-side role checks, input constraints, conditional writes, request caps and secret-free source.
- GitHub Actions build/deploy configuration, lockfiles and local preview server.

## Validation completed locally

- JavaScript syntax checks.
- API tests for anonymous and uninvited denial, account isolation, stale write/delete conflicts, cross-site request rejection, size/shape limits, malformed principals and AI configuration / quota / response handling.
- UI DOM tests exercise original Trackstar planner, save/load across all three tools, cross-module linkage/deep links, Academy progress, guest browser persistence and guest AI denial.
- AI provider and Azure storage are mocked in tests. No Azure deployment, actual model call, live authentication, full browser visual review, penetration test or institutional compliance assessment was performed.

## Before real production or commercial use

- Have an authorized housing subject-matter expert validate every regulatory, financial and timeline assumption. Existing tools model hypothetical outcomes; regional requirements may have changed.
- Complete HPD authorization and ethics/IP review. Use public sources and fictional data only until cleared. Do not publicly distribute nonpublic agency workflows.
- Run Azure live smoke test described in AZURE_DEPLOYMENT.md, verify storage ACLs, identity boundary, app settings, least privilege, logging, resource budgets and disaster recovery.
- Review security with a qualified engineer: dependency scanning, independent penetration test, monitoring/incident alerting, secrets rotation, managed identity/private networking if required, abuse protections, retention/purge policy and backup restores.
- Obtain accessibility and privacy reviews. Do not use actual tenant, applicant or student records without appropriate institutional contracts and privacy/consent process.
- Implement organization / instructor roles, user administration and explicit sharing permissions before supporting real multi-user classrooms or cross-user collaboration. This release has personal isolated workspaces only.
- Evaluate AI accuracy and misleading outputs before use, add authoritative source retrieval and independent citation verification if you need current regulatory guidance. Human review remains required.
- Limits: 75 projects per personal workspace, 30 saved scenarios per module, 300 KB maximum saved workspace. No payments, live agency integrations, course credentialing or collaborative shared workspaces.

## Rollback

Before merging, tag/branch the current GitHub version and keep workspace exports. If the pilot fails, redeploy the previous stable commit or original source (with its original workflow). Azure storage is separate from the static app and will not be removed automatically; do not delete it unless you intentionally want to remove pilot data. Confirm which app settings and Azure resources to retain.
