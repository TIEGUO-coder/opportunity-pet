# Opportunity Pet: current workflow and next steps

Updated December 17, 2026.

## Current product

The desktop app starts with Iron. First launch asks about the user's role and interests, with an option to skip. A single card presents an opportunity or its search status. Personal-pet creation is optional and starts from Change pet in that same card.

MAH provides scheduled research and agent execution. The macOS integration reads existing completed scout tasks and converts opportunities into sourced cards. Without a connected schedule, the app shows labelled examples. Downloading source does not launch the app, install MAH or create a search schedule.

## Daily scouting

Follow [the setup guide](docs/daily-scout.md) to connect a MAH project and schedule. Results are read on startup, every five minutes and on explicit refresh. Refresh does not trigger a search. Empty, partial, blocked, unavailable and cached results have distinct visible states.

The current project has verified reading a live MAH task artifact into the real application, and the reader/UI checks cover nonempty results, source actions, provenance, empty results, cache recovery and safe text rendering. Search status and opportunity availability must be judged from each actual run, not from a successful test.

Users supply their own MAH project and schedule. Historical task artifacts and user caches are not shipped in this repository.

## Continuing an opportunity

Make this happen saves the opportunity and its evidence before opening MAH. With the macOS CLI and a selected managed project it submits a separate task and reuses the saved task identity on retry. An app launch or locally saved file alone does not confirm task creation. The built-in task instructions limit work to the task and do not authorize publishing, contacting customers or charging money.

## Personal pet in MAH

The separate creation workflow collects photos in MAH, generates a multi-view preview for approval, then produces a complete movement pack. The desktop validates the accepted task result and imports durable frames without clearing the selected opportunity or preferences.

The workflow uses independently completed stages: prepare and wait for photos; produce a preview and wait for approval; generate and deliver the approved pack. User input continues the same task. Retries and restarts preserve its identity. An incomplete or invalid result does not replace the current pet.

On macOS the navigation helper can open the saved task in an already-open MAH project and verify its exact identity. This requires Accessibility permission and a compatible MAH UI. It is an OS UI adapter, not an official external task-link API. Unsupported platforms and failed navigation remain explicit retry states.

Stage handling, 80-frame import and playback have fixture coverage. Full real-photo likeness and generation still need end-to-end verification. See [the generation pipeline](docs/pet-generation-pipeline.md).

## Next priorities

- Verify a clean user's download, source launch, MAH setup and first real search.
- Simplify creation and configuration of a new user's scout schedule.
- Verify real personal-pet generation, approval, delivery and likeness with the owner.
- Replace OS task navigation with an official receiver when available.
- Extend MAH integration beyond the current macOS path.
- Ship the ready-to-open MAH project pack: MAH Open Project → Open Iron → role and interest card. The Mac pack bundles a universal runtime; personal-pet creation remains optional. Existing v0.1.2 standalone installers predate this workflow.
