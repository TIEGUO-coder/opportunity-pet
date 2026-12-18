# Automatic opportunity scouting — 2026-12-18

## Implemented behavior

After Start scouting (including Skip and start scouting), the app configures one daily 09:00 local-time MAH schedule and submits one immediate research task. Role and interests are part of the actual research prompt. Refresh remains read-only. A pause/resume control manages future daily runs without cancelling a running task. Startup checks local setup state and does not silently submit research because old preferences exist.

The per-project journal records stable IDs before submission. Retrying after a lost receipt, restarting, or clicking twice checks existing MAH records instead of making another schedule/search. Changing interest selections updates the same daily definition and gets one first search for that selection. Other schedules are left untouched.

## Verification

- `npm run check`: passed, including existing pet-generation/task workflows and new automatic-scout tests.
- `npm run check:scout`: passed with real Electron. Includes failure/retry, interest submission, pending search without examples, completed source cards, empty/blocked/partial/cache states and open-card/pet-choice preservation.
- `npm run check:entry`: passed. Default Iron and optional MAH pet creation remain intact.
- Live MAH test used an isolated temporary project. The official CLI confirmed the cron definition (`0 9 * * *`, `Asia/Shanghai`), the first task receipt and a running reader state. The test daily schedule was paused afterwards. See `mah-auto-scout-live-2026-12-18.json`. This is proof of real submission/progress; it is not yet a claim of a completed nonempty live search.
- Fresh portable Project Git seed initialized through official `mah project repair-local`, with its paired empty generation-0 coordination snapshot. No developer tasks or account state are in the seed.

## Issues found and corrected during live verification

Creating an origin containing only main made MAH repair report no change while task submission still required a coordination snapshot. The final seed is initialized through official local bootstrap before adding the portable remote during packaging. No coordination records were fabricated.

An immediate task requires the project to be registered/opened in MAH. The supported release flow already opens the project in MAH before Open Iron. The UI now gives an explicit open-project retry message if that prerequisite is missing.

Automatic review blocked one direct retry after an unconfirmed submission. Read-only schedule/task checks confirmed no schedule and no first task before retrying. Once a schedule existed, later retries updated that same fixed ID. Only one first-search task was submitted.

## Limits

MAH sign-in and working agent/search access remain prerequisites. This verification does not guarantee paid work, a nonempty search batch or execution at exactly 09:00 while the computer is asleep/offline. The Mac bundle is ad-hoc signed and is not notarized.

## Local packaged artifact

- Version: 0.1.5; source commit: `09398b8a40d89482f9bf2ac206d805b2ed03f4a6`.
- `npm run dist:dir -- --mac --universal` and `npm run bundle:mah`: passed.
- Local archive: `/tmp/OpportunityPet-v0.1.5.zip`; SHA-256: `5079e8778527adb0cef624e16fc10b5c7e00debda1ce88e0fda96c0235421569`.
- Extracted under a path with spaces; `scripts/verify-mah-project.js` passed for both architectures, matching source/app, default Iron, auto-scout module, portable binding, local remote and empty paired coordination.
- Official `mah project validate` passed, diagnostics empty and recovery none. MAH reports the expected data-format upgrade pending (14 → 15), performed by its current runtime when opening the project.

## GitHub publication

- Main implementation commit: `09398b8a40d89482f9bf2ac206d805b2ed03f4a6`; tag `mah-v0.1.5`.
- Actions run `50202463018`: package and publish jobs both succeeded, including all checks and extraction verification.
- Latest release readback confirms `mah-v0.1.5`, with `OpportunityPet.zip` (533,337,296 bytes) and its checksum asset uploaded.
- Published archive SHA-256: `6c12eba62dbe812141199d285b8938feb3ec7d7a065702e85d70ae6db8bd40ed`; the public checksum file matches the GitHub asset digest.
- `https://github.com/TIEGUO-coder/opportunity-pet/releases/latest/download/OpportunityPet.zip` returned HTTP 200 after publication.
- The real first-search task remained running at the final readback. Its daily schedule was confirmed paused in the isolated test project; this does not pause searches created by real users in their own projects.
