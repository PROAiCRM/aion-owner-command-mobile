# AION Development OS Mobile v0.5.3

Status: **owner-first interactive prototype + secure bridge reference / NOT live executor**.

This folder is isolated from the existing `development-os-mobile/` prototype and does not replace it.

## 95 / 5 build rule

Development OS follows the owner-approved reuse-first rule:

- **95%** — reuse proven capabilities: GitHub, Codex, GPT, GitHub Actions and standard platform primitives;
- **5%** — AION adaptation, orchestration, owner UX, bounded contracts, safety gates and Evidence glue.

Do not rebuild source control, coding agents, CI, generic task storage or orchestration when an existing capability is sufficient. Remove friction and hide technical plumbing from the owner-facing flow.

The primary owner screen must answer only:

1. what are we building;
2. what is happening now;
3. what needs the owner's decision;
4. what happens next.

## v0.5.3 owner-first correction

v0.5.3 is a thin layer over v0.5.2, not a rewrite.

It adds:

- robust repair of empty or incomplete stale task state;
- restoration of missing canonical Development OS tasks without deleting owner-created drafts;
- simplified current-task card without executor / dependency / Git internals on the primary surface;
- explicit **Нужно от тебя** card;
- explicit **Следующий шаг** card derived from the queue;
- friendly owner statuses instead of technical labels;
- technical Bridge / GitHub / GPT / Codex / CI state kept under an on-demand disclosure.

A second issue was found in the downloadable single-file package: its inline runtime JavaScript could execute in `<head>` before the UI DOM existed. The corrected phone package moves runtime execution after the body. This packaging bug did not change the branch architecture but could produce the observed static `0 / 0` screen in the downloaded HTML.

## What works in the mobile client

- prefilled Development OS queue;
- owner-readable current work / owner attention / next step;
- one-active-task rule and HIGH-risk Owner Gate;
- local state/history, TXT/MD/JSON import and JSON export;
- public GitHub read-sync;
- bounded Task Contract generation;
- optional Secure Bridge connection with short-lived session token in `sessionStorage`;
- GPT Planner request/plan review when a configured bridge is available;
- real dispatch/status code path for a configured bridge;
- GitHub workflow/PR/artifact Evidence ingestion after a real dispatch;
- no fake Codex completion when bridge is absent or its kill switch is OFF.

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

Bridge verification: **5/5 tests PASS** plus Node syntax checks.

## What is intentionally NOT live

- bridge is not deployed;
- no OpenAI/GitHub secrets are committed;
- executor workflow remains a template under `bridge/templates/`, not an active `.github/workflows` file;
- `AION_EXECUTION_ENABLED` remains false by default;
- durable audit storage is not implemented yet;
- no real Codex task has been dispatched from the phone;
- no product repo, DB, migration, deployment or customer-data write is authorized.

Therefore `DEVOS-008 Secure executor bridge GPT/Codex` remains an **Owner Gate for live activation**.

## Verification after v0.5.3

- new owner-layer JavaScript syntax: PASS;
- corrected standalone JavaScript syntax: PASS;
- standalone selector/DOM ID static smoke: PASS;
- standalone runtime moved after `<body>`: PASS;
- branch remains ahead-only and additive under `development-os-mobile-v0.5/`;
- no `.github/workflows` change;
- no merge authorized.

Headless Chromium was unavailable as a reliable renderer in the execution container, so the next visual proof remains a real-iPhone owner test.

## Next mandatory proof

1. open corrected v0.5.3 standalone on iPhone;
2. confirm the queue is populated and the primary screen shows current work, owner attention and next step;
3. confirm technical state stays secondary;
4. only after owner acceptance, separately authorize one disposable LOW-risk live executor proof.

GitHub remains the technical source of truth. The mobile UI is a control/view layer, not a second truth database.
