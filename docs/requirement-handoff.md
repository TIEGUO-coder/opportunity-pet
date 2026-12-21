# Opportunity → editable MAH requirement

Click **Make this happen** on an opportunity. In the MAH project already associated with the pet, **Propose a New Requirement** opens with the opportunity's desired outcome, context, original source/check time/budget evidence when available, risks and preferences filled in. Example ideas are explicitly identified as unverified ideas. The user can edit the same text area and choose **Submit Proposal**.

The pet does not click Submit Proposal, submit an execution task or create a published requirement. Submitting the form starts MAH's normal research/proposal workflow; it is not the same as approving a finished requirement.

## Runtime requirements

- macOS with MAH installed, signed in and the associated project open.
- macOS Accessibility permission for Opportunity Pet. Without it the card shows a retry instruction; no proposal is submitted.
- Current MAH English desktop labels. The installed MAH URL parser has no public requirement-draft prefill endpoint; the bundled Node-API adapter runs inside the authorized Opportunity Pet process and navigates visible controls rather than inventing a deep link or modifying MAH's internal storage.

The adapter verifies the selected project and exact text by SHA-256 readback, and checks that Submit Proposal is available before reporting success. A successful app launch alone never means a draft is prepared. A form with different existing text is left intact. Reopening the exact same draft is safe, while edits made in MAH are preserved.

## Verification on 2026-12-18

The real application main process, renderer button and installed MAH were used with an isolated pet profile. Onboarding/search was mocked solely to display a clearly labelled built-in example; no new research was submitted. Clicking Make this happen filled the real MAH form. Computer Use readback showed the complete text, an editable field and an enabled Submit Proposal button. The button was not clicked. The native receipt confirmed the exact draft digest and `submitted: false`; see `verification/mah-requirement-draft-2026-12-18.json`.

Unit checks cover sourced opportunity content, example labels, project isolation, exact-text acknowledgement, permission failures and the no-submission boundary. Existing pet/task navigation checks remain in place. This verification does not claim a new live opportunity was found: the current owner's separate MAH project showed pre-existing data repair and read-timeout notices, so its live search reader was unavailable during this check. Those records and pending deliveries were not repaired, approved or modified by this work.

## Published package

`mah-v0.1.6` was published from implementation commit `267be9174f18795aac2f18d60cd7fce6e96ca2d6`. Actions run `50240715728` completed all tests, both-architecture build, ZIP creation, extraction verification and publication successfully. GitHub latest-release readback confirms the named ZIP and checksum assets are uploaded. The ZIP is 533,373,100 bytes; SHA-256 `06bbe75ee175ab53f63e1d2965dfe1bb93f7c4089508bbbc8b4fdcb1c895ed21`.

## Follow-up guidance

After a successful prefill, the pet saves a local progress receipt and reads MAH status for that opportunity. It does not treat prefill as submission. See [opportunity progress](opportunity-progress.md) for identity matching, review/plan/automation conditions and the manual linking fallback after edits.

## Live prefill verification — December 21, 2026

The earlier separate helper reported missing Accessibility permission even with Opportunity Pet enabled in macOS settings. Requirement prefill now uses a native Node-API bridge inside Opportunity Pet, so it uses the app’s existing authorization. Retries do not reopen authorization prompts. The task navigator remains separate.

In the running desktop app, clicking **Make this happen** for **Remote Code Review and Evaluation** populated the selected MAH project's editable requirement field in English. Readback confirmed the opportunity, desired outcome, original source, budget translation, risks and English output instructions. **Submit Proposal** was enabled and the Requirements list still showed **Active 0**. Submit was not clicked; no approval or Automatic Evolution setting was changed.

The bridge verifies the selected project, preserves a different existing draft, and checks exact text and the enabled submit button again after a render delay before acknowledging success. Build hooks compile and package the native module for each Mac architecture.
