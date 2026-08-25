# AION Development OS v0.5.1 — Secure Executor Bridge

Status: **REFERENCE IMPLEMENTATION / NOT DEPLOYED / LIVE EXECUTION OFF BY DEFAULT**.

This bridge removes manual copy/paste between the owner mobile UI, GPT planning, Codex execution and GitHub Evidence without putting long-lived GitHub/OpenAI credentials into the browser.

## Pilot architecture

```text
Owner iPhone / mobile UI
        |
        | HTTPS + 15-minute owner session
        v
AION Secure Bridge
  - validates bounded task contract
  - blocks HIGH risk
  - repo allowlist
  - kill switch
  - optional GPT planner
  - GitHub workflow dispatch
        |
        v
GitHub Actions (technical source of truth)
        |
        v
openai/codex-action@v1
  - workspace-write sandbox
  - drop-sudo
  - allowed-path gate
  - repository-owned tests
        |
        v
branch + draft PR + CI + Evidence artifact
```

## Why GitHub Actions for the first pilot

The bridge uses a bounded CI job rather than a permanently exposed remote Codex process. This keeps the first trust boundary small and makes branch, PR, tests and Evidence naturally visible in GitHub.

## Security invariants

- No OpenAI/GitHub long-lived secret in browser/localStorage.
- Owner session token is short-lived and should remain in `sessionStorage` only.
- `AION_EXECUTION_ENABLED=false` is the default kill switch.
- `HIGH` risk tasks cannot auto-dispatch.
- Repository allowlist is mandatory.
- `allowedPaths` is mandatory and `.github/workflows` is forbidden to task executors.
- The executor workflow uses a narrow workspace-write sandbox and drops sudo.
- Task-supplied shell commands are never executed; verification comes from repository-owned configuration.
- `DONE` is never inferred from model prose; use GitHub run/PR/test Evidence.

## Local verification

```bash
cd bridge
npm test
npm run check
```

Current reference code: **5/5 tests PASS** plus Node syntax checks.

## Owner Gate before live activation

Live activation requires separately:

1. deploy bridge behind HTTPS;
2. put secrets into server/GitHub secret storage;
3. install the executor workflow in the explicitly approved test repo default branch;
4. use the narrowest GitHub credential / GitHub App permissions;
5. configure exact allowed origins/repos;
6. add durable audit retention;
7. keep `AION_EXECUTION_ENABLED=false` until a disposable LOW-risk proof is ready;
8. only then enable the kill switch for that controlled proof.

No product database, migrations, deployment, customer data or production write is authorized by this reference implementation.
