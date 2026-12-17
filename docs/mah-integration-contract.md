# MAH integration contract

MAH runs research and agent tasks; Opportunity Pet presents opportunities and records the owner's decision. The current implementation uses the installed macOS MAH CLI. Packaging targets other operating systems, but equivalent MAH integration has not yet been implemented there.

## Project binding and scout results

A managed launch can provide the MAH project root. A standalone user connects a project through the desktop card and selects a schedule. Bindings and result caches are local per-user state, not repository contents.

The scout reader lists schedules and completed runs using official CLI reads, verifies the completed task and reads its user-visible `artifacts/opportunities.json`. It validates timestamps, public source URLs and document structure, deduplicates source links and caches the last valid batch by project/schedule. It does not run or alter the schedule. See [the setup and result contract](daily-scout.md).

A new completed batch replaces older suggestions even if empty. An already-open or saved opportunity remains reviewable. Running, failed, partial, blocked, empty, invalid-result and cached/offline states remain distinguishable. A connected scout must not silently fall back to fabricated example results.

## Opportunity task handoff

Save the chosen opportunity, preferences and source provenance before attempting MAH launch. On supported macOS installations, select a managed project and submit a separate task through the official CLI. Keep a stable task identity and query it before retrying, to avoid duplicate submissions.

The Creator Store example can build a local product ZIP, guide and storefront preview. Because MAH does not admit ZIP attachments directly, the task receives an encoded transport and SHA-256, restores and verifies the archive, and delivers files within its own artifacts. Other opportunities receive a context-based experiment task. Source provenance must survive either path.

The task must not alter the pet's source project, publish, contact customers or charge money. A local preview or example revenue display is never proof of a published product or sales.

If MAH is absent, open its official download page and retain the selection for retry. A failed task submission, saving a file or opening MAH is not a successful task handoff. Only a confirmed task receipt establishes submission. No automatic business roadmap or storefront is claimed by the current button.

## Personal-pet creation

This is a different task from the accepted business opportunity. Photos and preview approval occur in MAH. The desktop reads only accepted stage checkpoints and imports only a complete validated pack. See [the generation pipeline](pet-generation-pipeline.md) and [current plan](../PLAN.md).

A macOS Accessibility adapter navigates to the saved personal-pet task and verifies the selected project and task identity. It requires permission, an already-open project and compatible MAH UI. This is not an official task deep link and does not prove successful image generation.

## Developer extension boundary

The legacy `mah-integration.js` adapter supports local preview/state tests and future integration work. Its simulated resources are not evidence that the current Make this happen button has created live resources. New adapters must use supported MAH APIs and return actual identifiers before the UI claims success.

## Optional local macOS autostart

The source-only `npm run mah:autostart -- enable` command installs a user LaunchAgent using the native bridge. It watches MAH application-launch events and starts the configured pet component. It is tied to that local component path, requires Swift tools for setup, and is not enabled automatically by a repository or app download. Inspect with `status`; remove the active setting with `disable`.
