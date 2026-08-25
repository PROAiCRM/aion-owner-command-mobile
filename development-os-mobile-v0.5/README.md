# AION Development OS Mobile v0.5.2

Status: **interactive owner prototype + secure bridge reference implementation / NOT live executor**.

This folder is isolated from the existing `development-os-mobile/` prototype and does not replace it.

## 95 / 5 build rule

Development OS follows the owner-approved reuse-first rule:

- **95%** — use proven existing capabilities and products where they already solve the problem: GitHub, Codex, GPT, GitHub Actions and standard platform primitives;
- **5%** — AION-specific adaptation, orchestration, owner UX, contracts, safety gates and Evidence glue.

Do not rebuild source control, coding agents, CI, task storage or generic orchestration when an existing proven capability is sufficient. Prefer composition over invention. Remove friction and hide technical plumbing from the owner-facing flow.

Owner-facing default view must answer only:

1. what are we building;
2. what is happening now;
3. what needs an owner decision;
4. what happens next.

Technical details remain available on demand, not on the primary path.

## v0.5.2 correction from iPhone evidence

A real iPhone screen recording exposed an empty-state migration bug: stale browser state with `tasks: []` could override the prefilled queue and show `0 / 0` with an empty current-task card.

v0.5.2 repairs that invalid state before app boot and restores the canonical prefilled queue. The primary screen was also simplified: bridge / Codex / CI plumbing now sits behind **Technical state** instead of competing with the current owner task.

The owner-facing target is intentionally boring and clear: one goal, one current task, one required decision, one next step. Existing tools do the heavy lifting underneath.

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

## Branch verification after v0.5.2 simplification

Comparison against `main` remains clean:

- branch is ahead only;
- all changed files remain inside `development-os-mobile-v0.5/`;
- no existing `development-os-mobile/` file changed;
- no `.github/workflows` change;
- no deletions;
- no merge authorized.

## Next mandatory proof

1. review v0.5.2 on iPhone;
2. verify that the prefilled queue is restored and the main screen is understandable without technical knowledge;
3. separately approve a disposable LOW-risk live proof;
4. deploy bridge behind HTTPS with scoped secrets;
5. install the executor workflow only in the explicitly approved test repository;
6. keep kill switch OFF until the controlled proof is ready;
7. execute one synthetic bounded task and verify branch → PR → tests → Evidence → mobile status.

GitHub remains the technical source of truth. The mobile UI is a control/view layer, not a second truth database.
