# AION Development OS Mobile v0.5

Status: **interactive prototype / owner review**.

This folder is isolated from the existing `development-os-mobile/` prototype and does not replace it.

## What works in v0.5

- prefilled Development OS task queue;
- current-task view in plain language;
- dependency-aware READY / BLOCKED logic;
- local task status changes and history;
- Owner Review accept / return actions;
- Owner Gate visibility for high-risk work;
- task import from JSON / TXT / MD;
- state export to JSON;
- Task Contract copy for bounded Codex handoff;
- browser-local persistence through `localStorage`;
- public read-only GitHub sync for recent commits from `PROAiCRM/aion-owner-command-mobile`;
- Evidence list that distinguishes local UI evidence from GitHub evidence.

## What is NOT implemented

- no secure write access to private GitHub repositories from the browser;
- no direct GPT planner runtime;
- no direct Codex executor runtime;
- no automatic PR/CI Evidence bridge to `PROAiCRM/AION-Service-CRM`;
- no autonomous architecture changes;
- no production deployment or product data access.

The `Start` flow for eligible tasks is explicitly a **UI workflow simulation** until a secure executor bridge is designed and owner-approved.

## Security boundary

GitHub / OpenAI credentials must not be stored in this static mobile client. A future executor bridge requires scoped server-side credentials, approval policy, audit log and kill switch.

## Current Owner Gate

`DEVOS-008 Secure executor bridge GPT/Codex` remains **HOLD** until the integration architecture is separately reviewed and accepted.

## Next required validation

Open v0.5 on a real iPhone and verify the owner workflow before any merge or secure executor implementation.
