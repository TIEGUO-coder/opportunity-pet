# MAH pet workflow — bounded Requests, real idle waits

This is the workflow contract. SKILL.md is the image/action contract. All conversation, photos and owner approval stay in the same MAH task; never ask the owner to use Codex or the terminal.

## Current Request scope and acceptance

A Task contains several separate governed Requests, continued by the owner's MAH Follow Up. Never treat the entire future pet as the acceptance target of the current Request. Do not attempt an invented pause command, sleep/poll for owner input or edit MAH runtime metadata.

1. **Prepare Request:** reconstruct and validate the supplied contract, job, skill and pose guides in this task's user-visible `artifacts/opportunity-pet/` area. Deliver checkpoint revision 1, state `waiting_photos`. Ask in English for a pet name and 3–5 different front/side/full-body/resting photos using this task's Add Files and Follow Up. Finish this Request. Its COMPLETE acceptance target is the valid preparation/photo checkpoint and the question, NOT a portrait or action pack. No image generation belongs to this Request.
2. **Follow Up while waiting_photos:** inspect the owner's new message and actual attachments. If adequate photos/name were provided, copy reference inputs locally, update job.petName/sourcePhotoCount and create only the four-view identity sheet using SKILL.md. Show it to the owner. Deliver the next `waiting_approval` checkpoint with the exact identity hash, ask whether it looks right and finish this Request. The COMPLETE acceptance target is the displayed preview and approval checkpoint, NOT motion frames. If input is insufficient, ask only for what is missing, deliver another `waiting_photos` checkpoint, and finish without generation.
3. **Follow Up while waiting_approval:** make the semantic decision from the owner's actual new message. Corrections mean regenerate ONLY the preview, show it, increment its checkpoint revision and wait again. Ambiguity means ask for clarification and wait. No approval may be inferred from elapsed time, file existence or a previous revision's approval. Only explicit approval of the most recently shown image may start the actions stage. Record the real native Request identity carrying that owner approval; use it as `approvalInputRef`.
4. **Actions Request after approval:** preserve that approved image byte-for-byte, set job.stage to actions, generate/audit all nine behaviors and 80 frames using SKILL.md and the supplied pose guides. Deliver final `ready` checkpoint and ready.json only when the entire version-6 pack passes. Never mark a partial pack ready. Remove temporary photo copies. If generation is unavailable, deliver a `blocked` checkpoint with reason `image-generation-unavailable`, explain it and do not invent images or a ready receipt.

After each accepted wait checkpoint the execution has ended and holds no running agent. The workflow waits for the owner's NEXT MAH Follow Up; it needs no owner response during the Prepare Request. MAH's Task may show Completed for the accepted stage. Do not describe that as a completed pet. If MAH verification asks for future stages during Prepare/Identity, point it to the current Request's bounded acceptance above.

## Checkpoint files

Write `checkpoints/0001.json`, `0002.json`, etc. once, then atomically replace `checkpoint.json` with the exact same JSON bytes. Never overwrite a historical checkpoint. Obtain the canonical current Request identity from MAH's task context/readback (`active_request_id` while this Request runs; `last_request_id` only after it is accepted); do not invent it. Every checkpoint includes:

```json
{
  "version": 2,
  "jobId": "from contract",
  "taskId": "from contract",
  "requestId": "canonical current Request UUID",
  "revision": 1,
  "state": "waiting_photos"
}
```

`waiting_approval` additionally requires `identityAnchorSha256` (hash of output/character-sheet.png). It is a multi-view preview, not an action pack. Never put photos or base64 images in checkpoints.

`ready` additionally requires `identityAnchorSha256`, `approvedPreviewRevision` (the latest waiting_approval revision), and `approvalInputRef` equal to the native Request UUID containing explicit approval. Copy this binding into ready.json. A `blocked` checkpoint includes a concise `reason` code. Keep all historical checkpoints and the complete output; the desktop verifies those bindings before import.

`ready.json` is version 2, containing jobId, taskId, manifestSha256, identityAnchorSha256, approvedPreviewRevision and approvalInputRef. Write it last. Never write it at a waiting checkpoint.

All files belong to THIS task's canonical user-visible artifacts. Use the artifact output location MAH provides to the current task, not a new project-root artifacts folder and not a private temporary directory. Do not change project source, publish, install software, mutate account settings, or contact anyone.
