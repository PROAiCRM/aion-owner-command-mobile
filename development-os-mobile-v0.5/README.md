# AION Development OS Mobile v0.5.1

Status: **interactive owner prototype + secure bridge reference implementation / NOT live executor**.

This folder is isolated from the existing `development-os-mobile/` prototype and does not replace it.

## What works in the mobile client

- prefilled Development OS queue;
- owner-readable current task and dependencies;
- one-active-task rule and HIGH-risk Owner Gate;
- local state/history, TXT/MD/JSON import and JSON export;
- public GitHub read-sync;
- bounded Task Contract generation;
- optional Secure Bridge connection with short-lived session token in `sessionStorage`;
- GPT Planner request/plan review when a configured bridge is available;
- real dispatch/status code path for a configured bridge;
- GitHub workflow/PR/artifact Evidence ingestion after a real dispatch;
- no fake Codex progress when the bridge is absent or its kill switch is OFF.

## Secure bridge reference implementation

See [`bridge/`](./bridge/).

The bridge provides:

- owner passcode → 15-minute HMAC session;
- origin allowlist;
- repository allowlist;
- bounded-task validation;
- mandatory `allowedPaths`;
- automatic block for HIGH-risk tasks;
- global `AION_EXECUTION_ENABLED=false` kill switch by default;
- optional GPT Planner through the Responses API;
- GitHub Actions workflow dispatch for Codex execution;
- status lookup for workflow run, draft PR and Evidence artifacts;
- JSON audit events.

Local verification currently passes **5/5 bridge tests** plus Node syntax checks.

## What is intentionally NOT live

- bridge is not deployed;
- no OpenAI/GitHub secrets are committed;
- executor workflow is a template under `bridge/templates/`, not an active `.github/workflows` file;
- `AION_EXECUTION_ENABLED` remains false by default;
- durable audit storage is not implemented yet;
- no private product repo, DB, migration, deployment or customer data write is authorized.

Therefore `DEVOS-008 Secure executor bridge GPT/Codex` remains an **Owner Gate for live activation** even though its bounded reference code now exists.

## Next mandatory proof

1. review v0.5.1 on iPhone;
2. review bridge code and security boundary;
3. separately approve a disposable LOW-risk live proof;
4. deploy bridge behind HTTPS with scoped secrets;
5. install the executor workflow only in the explicitly approved test repository;
6. keep kill switch OFF until the controlled proof is ready;
7. execute one synthetic bounded task and verify branch → PR → tests → Evidence → mobile status.

GitHub remains the technical source of truth. The mobile UI is a control/view layer, not a second truth database.
