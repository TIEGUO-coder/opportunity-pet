# Opportunity Pet × MAH Plan

Updated: 2026-12-14 (Asia/Shanghai).

## Product flow

The existing English desktop pet is the entry point. Iron is available immediately. Preserve the existing pet artwork, translucent card, opportunities, preferences and selected opportunity. Show only one card at a time; Change pet replaces the contents of that card, and Back restores the opportunity.

## Personal pet creation in MAH

### Pause/resume correction (2026-12-10)

The first live all-in-one request failed final verification while asking for photos. Replace that request contract with bounded, independently accepted stages on the same MAH task, continued through official Follow Up. Do not ask an idle worker to keep running, change MAH runtime files, or relabel a failed task as paused.

| Current request | Its acceptance evidence | Persistent workflow state after acceptance | Next trigger |
| --- | --- | --- | --- |
| Prepare | Reconstructed contract/guides and a photo-request checkpoint | `waiting_photos` | Owner sends photos/name in MAH |
| Identity | Multi-view image and its hash, shown to the owner | `waiting_approval` | Owner approves the latest image or requests changes |
| Revision | Revised image and a new preview revision/hash | `waiting_approval` | Owner decision on that revision |
| Actions | Complete audited pack, approved-anchor binding and delivery receipt | `ready` | Desktop validation/import |

At a wait point MAH has completed only the current stage; no agent is running, no next-stage work is submitted, and the desktop shows the corresponding wait state. MAH does not currently expose a public generic task-pause command; do not claim its native task status is `waiting_for_user` when it is `completed`. A Follow Up creates the next governed Request on the same task. Each acceptance checks only that Request's stage obligations. Do not require final action frames at the photo or identity checkpoint.

Checkpoints are append-only revisions bound to job/task/request identity. Only checkpoints from a canonically accepted MAH request are consumed. Approval must refer to the latest presented image hash and native owner-input Request, and corrections invalidate older approval. Incomplete, stale, rejected or mismatched checkpoints never activate a pet. Tests must cover both waits, restart, corrections, approval, final import and stopped execution without owner photos or live image generation.

Heavy PNG validation/splitting must run outside Electron's main thread. Predecode frames before activation; verify elapsed-time playback, every complete action and measured frame timing with clearly labelled fixtures. Frame count alone does not establish natural motion or likeness. Real generation is outside this repair's requested validation scope.

1. **Create my pet in MAH:** persist one creation request before contacting MAH. If MAH is missing, open its download page and retain the request. After installation, retry the same request.
2. **Create and open the task:** use MAH's official CLI to create one dedicated pet task. Reuse its saved task ID after retry or restart. Request a task-scoped workflow, without modifying the pet source project. The target experience opens that exact task automatically.
3. **Photos:** the MAH agent asks the owner to upload 3–5 different, clear photos in the task: front, side, full-body and resting. No photo upload or Codex-message copying is required in the desktop pet.
4. **Identity:** the agent generates a front/side/rear-three-quarter/resting multi-view identity sheet, shows it to the owner and waits for approval. Corrections remain within the real animal's appearance. Do not generate the full movement pack before approval.
5. **Actions:** preserve the approved identity and follow the existing version-6 action-pack contract and deterministic pose guides: nine behaviors, 80 frames, including sixteen gaze directions. Image-generation unavailability, identity drift and invalid output must be reported; never substitute Iron or a moving photo cutout.
6. **Delivery:** the agent saves the complete pack and a request-bound completion receipt in its task artifacts. The desktop pet reads the canonical task state, validates the complete pack, copies it into durable local pet storage and activates it. Preserve the selected opportunity and preferences. Do not depend on temporary MAH worktrees or a manual folder import.
7. **Recovery:** the desktop pet resumes checking the same task after restart. Waiting for photos, waiting for approval, generating, unavailable, failed and ready remain distinct. Retry must not create duplicate tasks or replace the current pet with partial files.

## Acceptance checks

- A fresh install starts with Iron; the creation flow stays inside the existing single card.
- Repeated clicks and app restarts reference the same MAH task.
- The task asks for photos and approval in MAH, without asking the user to open Codex or copy a prompt.
- An approved, complete result returns automatically to the desktop pet and remains usable after restart and MAH task cleanup.
- Bad/missing images, failed tools, incomplete packs and a stopped MAH leave the current pet usable with an honest retry/status message.
- Verify the actual MAH task receipt and native desktop UI separately from fixture tests. A fixture does not prove real photo likeness or real generation.

## Current MAH integration boundary

Verified against the installed official CLI and desktop code on 2026-12-10: `task submit`, `task show`, attachments and task-scoped artifacts are available. The desktop URL parser supports account/fleet/privacy routes, but no external task-navigation route. CLI `app` exposes command-entry and upgrade operations, not task navigation.

Creating a task and opening MAH remain separate outcomes. On macOS, the desktop now includes a native Accessibility navigation adapter: reuse the official task receipt, activate the installed MAH, select the open project by its full path, select Workbench and the saved task, then verify the selected project and exact Current task ID. A title match or application launch is never success. No MAH installation or private runtime files are edited. This is an OS UI adapter, not an official MAH task-link API.

The adapter needs macOS Accessibility permission; when unavailable the existing single card explains the one-time setup and retry. It only navigates projects already open in MAH and task rows exposed by its active/archived list. Missing projects, changed UI, timeouts, unsupported platforms and mismatched IDs return an honest retry state while preserving the same task. Packaged Mac builds include an architecture-specific compiled helper; end users do not need Swift/Xcode. A future official task-navigation receiver should replace this adapter.

## Separate opportunity execution flow

Make this happen continues the selected business opportunity in MAH. Personal-pet generation is a separate task and must never replace the user's business opportunity or the development project's roadmap. New-software onboarding remains a later part of this plan. Daily scout results follow the read-only integration below.

## Implementation evidence

- Implemented: saved request/UUID, idempotent official task submission, task instructions for photo collection and identity approval, pose-guide attachment, completed-result validation, durable local frames, automatic renderer activation and acknowledgement.
- Automated checks: `npm run check:pet-creation` exercises receipt loss/restart, concurrent clicks, the real 80-frame validator and durable storage. `npm run check:entry` exercises the real Electron card, failed-image protection and activation without losing the opportunity/preferences. These use fixtures, not real animal generation.
- Live desktop check: clicking the existing card created MAH task `706425c0-50b4-4abb-9fc8-f2fc4cffa7ca`, titled **Create my Opportunity Pet**, in the current Opportunity Pet managed project. Official task readback confirmed `active` with the contract attachment. The task was opened in MAH manually for inspection; this is not evidence of programmatic task navigation.
- Still to verify with the owner: real photo upload, likeness approval, actual image-generation capability, completed delivery and activation of that real pet. Do not mark this acceptance complete using the fixture result.

## Verification and animation scope for this repair

The owner explicitly does not need to upload photos now. No live image-generation calls or real animal images are used for validation. The old failed all-in-one MAH Request was continued through the official Follow Up, accepted for its Prepare-stage obligations and read back as `completed` with a request-bound `waiting_photos` checkpoint. The failed historical Request is preserved, not relabelled.

The image path remains photos → four-view identity preview → owner approval → ten 4×2 action sheets → nine behaviors/80 normalized transparent frames (16 gaze frames) → predecoded Canvas playback. Image generation is delegated to the configured MAH agent, without requiring the owner to operate Codex. A read-only local CLI check reports `image_generation` stable/enabled; this proves configuration, not successful MAH image output. Actual generation, likeness and natural motion remain explicitly untested in this repair.

Implementation now processes PNG frames in a worker thread and predecodes them before activation. Playback was corrected to preserve chronological poses after a delayed refresh and to avoid getting stuck at fractional frame durations. Tests cover 1–30 FPS timing, both wait states, corrected-preview approval fences and all 80 actual Canvas draws. The machine-specific fixture report is `docs/verification/pet-playback-2026-12-10.json`; it records outliers as well as 95th-percentile timing, not a blanket no-stutter guarantee.

The native, isolated workflow verification uses no real photos or image generation and writes its canonical Task/Request receipts to `work/mah-pet-live-verification/evidence.json`. Completion must be read from that evidence, not assumed from submission. Fixture results are never activated in the owner's production pet storage.

## Final repair acceptance — 2026-12-10

- **Live MAH waits and continuation: passed.** The isolated test Task `d4ca042b-ec08-4435-a2a0-4166b4a0bddb` accepted photo-wait Request `9d3f6afe-f119-4f1e-bc53-e79f4cb82d58`, preview-wait Request `18947220-a543-4070-bdae-d99c24bfa72e`, and final fixture-delivery Request `ae692de9-b476-4b45-b339-14fbe52acf45`. Both waits had canonical Completed stage status, no new Request without input and successful desktop-manager restart readback. The gateway temporarily refused the final continuation; the accepted wait was preserved, and retry on the same Task succeeded.
- **Original failed workflow: repaired and idle.** Task `706425c0-50b4-4abb-9fc8-f2fc4cffa7ca` now has an accepted revision-2 `waiting_photos` checkpoint bound to Request `e632582f-e1d3-41e4-a975-a5af68141288`. Its older failed Request remains history. No owner photos or generated pet were produced. The saved workflow now distinguishes the running `active_request_id` from the prior accepted `last_request_id`.
- **Round trip: passed with explicit fixtures.** The native MAH output was copied, hash/approval/history validated and split into 80 durable transparent frames only in isolated test storage. Production Iron and opportunity/preferences were not replaced. Wait recovery from archived user artifacts is covered by local tests; no real Task was archived for this test.
- **Complete playback: passed with fixtures.** The actual Canvas renderer drew all nine chronological actions (eight frames each, sixteen for gaze). A stalled refresh no longer skips unseen poses, and fractional frame durations no longer lock a pose. Timing tests cover looped and one-shot actions from 1–30 FPS. Heavy PNG work runs in a worker; frames are decoded before switching profiles.
- **Measured limitations:** latest fixture playback 95th-percentile refresh interval 17.6 ms, maximum 100.3 ms. Preparation/decode had a 467.5 ms maximum refresh gap. This is not a universal no-stutter claim or proof of naturally generated pet motion. Real animal likeness and real MAH image output remain outside this repair's no-photo/no-generation validation scope.
- **Evidence:** [native workflow receipts](docs/verification/mah-pet-flow-2026-12-10.json), [Canvas frame/timing report](docs/verification/pet-playback-2026-12-10.json), [read-only image-generation feature inspection](docs/verification/mah-pet-capability-2026-12-10.json). Existing `npm run check`, `check:pet-creation`, `check:entry` and `check:playback` passed. The pet-creation regression check is now included in the default `check` command.

The official external MAH task-navigation receiver remains unavailable. The 2026-12-11 macOS adapter below provides a separately verified UI navigation path; the pause/resume repair itself did not add a receiver.

## macOS task entry — 2026-12-11

- The original desktop card button now attempts verified navigation to its saved MAH task. No website or second card was introduced.
- Live button check reached **Create my Opportunity Pet**, task `706425c0-50b4-4abb-9fc8-f2fc4cffa7ca`; native MAH UI independently showed the exact same Current task ID. The task remains at its accepted `waiting_photos` stage. No photos were uploaded, no follow-up Request or real image-generation run was submitted.
- Regression checks cover exact-ID acknowledgement, missing permission, timeouts, invalid targets, unsupported platforms, retry and preservation of the single card. Polling preserves navigation errors and the pending button state.
- **Cross-project check: passed after correction.** From both My MAH Project and 111, the original card button selected Opportunity Pet and opened **Create my Opportunity Pet**. Native MAH UI independently confirmed Current task ID `706425c0-50b4-4abb-9fc8-f2fc4cffa7ca`. The final 111 check used one button click, with no manual task selection or refresh. Earlier attempts exposed task-read delays and recoverable list-refresh failures; those led to the correction below. Evidence: [navigation check](docs/verification/mah-task-navigation-2026-12-11.json). No photos, real generation or distribution-package execution were performed.

## Cross-project entry correction — 2026-12-11

Reopening a confirmed version-2 submitted pet task now navigates using its saved receipt immediately, without blocking on another CLI task read or submitting a Follow Up. The native adapter avoids reselecting active tabs and keeps one navigation pending while MAH switches project and loads task rows. It no longer treats an early filter render or a fixed 20-second wait as a completed list. If MAH exposes “Task list could not be refreshed”, navigation invokes its visible Refresh Tasks action automatically, with at most two retries separated by 15 seconds, within the same bounded navigation. This is a task-list read retry, never a task execution or Follow Up. Success still requires the correct project tab and exact task ID. No photo upload, image generation or unrelated checks belong to this change.

Live acceptance: passed from both other open projects using the original desktop card. The final native task-ID check passed after the Refresh Tasks recovery was added. Only the navigation regression and native helper compilation were run for this correction; no unrelated test expansion. MAH backend failure beyond the bounded retry remains an honest error, not a success claim.

## Daily scout results — 2026-12-14

Read the existing MAH daily scout schedule through `task schedule list`, `runs`, `task show` and `task context --read artifacts/opportunities.json`. Never create, trigger or change a schedule merely to refresh the pet. Bind by saved schedule UUID; first discovery accepts only the unique exact product title “机会宠物：每日真实需求侦察”. Multiple matches require explicit schedule selection. Project binding uses the existing managed launch or user-selected project.

Replace curated suggestions with the latest completed batch when a scout schedule is connected, including an empty batch. Preserve current open/saved opportunity while new batches arrive. Validate document structure, timestamps and public HTTP(S) source links; deduplicate by canonical source URL without making new semantic screening decisions. Preserve the producing Agent's evidence, risks and source references through Make this happen. Never show illustrative sales outcomes for sourced opportunities.

Refresh on startup, every five minutes and on explicit refresh, coalescing concurrent reads. Persist the last valid batch per project/schedule in local user data for restart/offline use. Label stale cached results, running/failed jobs, partial search, blocked search, no matches, missing artifacts and unavailable MAH distinctly. Source links open only through a validated main-process HTTP(S) boundary. Curated cards remain explicitly labelled examples only when no daily schedule is connected.

Acceptance: fixture tests cover batches, deduplication, empty/blocked/partial results, malformed documents, failed/running jobs, offline/restart recovery, project isolation and handoff provenance; real Electron rendering verifies states, links and preservation of the open card. Read the existing real schedule and today's artifact without triggering a run. A successful schedule run is not proof of nonempty search results.

### Daily scout verification

Implemented and verified 2026-12-14: `npm run check` passed, including the daily batch reader tests. The dedicated Electron scout UI test passed for sourced cards, safe text and links, provenance handoff, background refresh preserving the current card, empty/partial/blocked/cache states and pet-choice preservation. The existing single-card entry regression also passed.

`scripts/verify-mah-scout-live.js <managed-project-root>` exercised the real application main process, preload IPC, installed MAH CLI, canonical completed Task document and rendered card using isolated temporary user data. Today's run returned `partial`, zero opportunities, and the next scheduled run at December 15, 09:00 on the viewing machine. Evidence and screenshot: `docs/verification/mah-scout-live-2026-12-14.json` and `.png`. No schedule was modified and no new run was triggered. This is source-checkout verification; packaged release distribution is not part of this change.
