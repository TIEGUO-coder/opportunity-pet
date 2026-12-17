# Pet Generation Pipeline

The product plan is [PLAN.md](../PLAN.md). The English desktop app starts with Iron. Change pet replaces the contents of the existing opportunity card with a MAH creation entry; returning preserves the opportunity and preferences.

## Owner experience

1. Click **Create my pet in MAH** in the existing desktop card.
2. If MAH is absent, install it from the download page and retry. The request survives restart.
3. The official MAH CLI submits **Create my Opportunity Pet** once in the bound/current managed project. Retries reuse its saved UUID.
4. The Prepare Request reconstructs the contract/guides, asks for photos, and is accepted with a `waiting_photos` checkpoint. It ends and releases its agent. The owner need not upload anything now. A later MAH Follow Up containing photos/name starts the next bounded Request.
5. The Identity Request creates and shows only a multi-view preview, then is accepted with `waiting_approval` and ends. A correction Follow Up produces a new preview revision. Only explicit approval of the latest preview starts the Actions Request. Future stages are never acceptance obligations at either wait point.
6. The agent generates and audits the complete action pack, then delivers a request-bound receipt and files in its canonical task artifacts.
7. The desktop app checks task status, validates and copies the finished bundle into its own durable storage, then activates the personal pet without clearing the opportunity or preferences.

## Action contract

The staged Request/checkpoint contract is [MAH-WORKFLOW.md](../skills/pet-action-pack/MAH-WORKFLOW.md). MAH has no public generic task-pause command: its accepted stage shows Completed while the pet workflow waits. No agent runs between stages. Follow Up is the supported same-task continuation, not an invented wait command or a rewrite of failed Task metadata.

Version 6 is authoritative in `src/pet-generation.js` and `skills/pet-action-pack/SKILL.md`: nine actions (`idle`, `walk`, `settle`, `gaze`, `sleep`, `happy`, `chase`, `catch`, `yawn`), eight frames each except sixteen for gaze, 80 frames total. The approved character sheet is immutable. The supplied deterministic pose guides and identity anchor are bound by SHA-256 in the quality report.

The MAH task receives a JSON attachment containing job metadata, the existing action-pack skill and base64 pose guides with their hashes. It reconstructs this material in `artifacts/opportunity-pet/`, works there and keeps source-project access read-only. It must not cut out or animate a source photo, substitute Iron, invent identity approval or claim image generation exists when unavailable.

## Completion and local storage

Deliver `artifacts/opportunity-pet/output/` containing the approved character sheet, ten action sheets, manifest and quality report. Write `artifacts/opportunity-pet/ready.json` last, with `version: 2`, the exact `jobId`, `taskId`, `manifestSha256`, approved `identityAnchorSha256`, `approvedPreviewRevision` and native `approvalInputRef`. Keep append-only historical checkpoints. The final checkpoint must bind approval to the immediately preceding preview revision and its unchanged image bytes.

The pet consumes checkpoints only after the corresponding MAH Request is canonically `completed`. It verifies task/job/current Request identity, checkpoint history and revision fences. Wait checkpoints have no final-image requirement and never invoke the frame importer. A final ready checkpoint additionally requires the immutable latest-preview approval binding, delivery receipt and complete files. The pet copies only expected regular files, then runs background removal, identity/guide audit and meaningful-motion validation in a worker thread before activation. It does not import partial work. Validated frames live below the desktop app's user-data `mah-pets/` directory; they do not depend on the task worktree remaining available. Acknowledgement is recorded only after the renderer saves and activates the profile. Restart resumes the saved request.

## Current limitations and honest states

Task submission uses the installed MAH CLI on macOS. MAH 0.1.2251 still has no supported external task-navigation endpoint. The desktop now uses a macOS Accessibility adapter to select the open project and saved task, wait for the task list and verify the exact Current task ID. This requires one-time OS permission and an already-open project; unavailable navigation remains retryable on the same saved task. It does not submit a follow-up or start image generation. See PLAN.md for the live evidence and limitations.

Real generation requires the owner to upload photos and approve the preview in MAH, and requires a MAH agent with image-generation capability. No user photos are attached by the desktop app. MAH owns execution, questions, approval and retries; the desktop polls only the saved creation task's progress and imports its verified result. Waiting, stopped, missing delivery and invalid delivery do not replace the current pet.

The old Codex handoff helpers remain for existing local jobs and test coverage; they are not the entry shown to new users.

## Playback and verification boundary

Each action sheet is sliced into chronological frames, normalized to a 512×512 canvas and consistent baseline, and rejected if required files, distinct poses or quality evidence are missing. This validates file/pose structure; an agent still owns visual judgments about identity and natural motion.

Heavy PNG processing runs in `pet-frame-worker.js`, outside Electron's main thread. The renderer predecodes every frame before switching profiles. Refresh-synchronized playback advances one pose at a time after a delayed refresh, so it does not skip unseen motion beats. Fractional durations such as 1000/6 are checked to avoid a frame-boundary stall. Gaze still uses the complete sixteen-frame direction set.

`check:pet-creation` exercises accepted waits/restart/corrections/approval/delivery and background-thread responsiveness. `check:entry` exercises the real single card, both wait messages, failure protection and import. `check:playback` renders all eighty clearly labelled synthetic frames with the production Canvas functions and records preparation/playback refresh gaps. The live `verify-mah-pet-workflow.js` uses an isolated MAH task and synthetic attachments; it must never generate real images or activate the owner's real pet. Test evidence is not a claim of real likeness, natural motion, provider readiness or universal stutter-free performance.
