# Source setup verification — 2026-12-22

## Confirmed locally

- A fresh, independently identified MAH project was created from committed application source, using only local Git remotes.
- Initialization completed with `ready: true`, installed locked npm dependencies and Electron 43.2.0 for the local architecture, and registered the supported `npm` CLI target labeled **Open Iron**.
- Opening that fresh project in MAH and clicking **Open Iron** launched the transparent desktop app from `components/app/src/renderer.html?fromMah=1`, rather than an older packaged app.
- The actual first card displayed **IRON · 1 OF 2**, **What are you good at?**, the six English role choices and **Skip and start scouting**. No start button was clicked.
- MAH Home showed **Active 0**, **Waiting 0**, **Automatic Evolution: off** and **No schedules yet**. Official task-list readback returned an empty tasks array after launch.
- Source setup and launcher regression checks passed. The broader application checks and scout UI fixtures passed before this live initialization, including the English clipboard fallback and manual-paste guidance.

## Boundaries

This verifies installation and sidebar launch on the development Mac, not Gatekeeper behavior on every new Mac. The Electron runtime is used unchanged from npm; no Developer ID or Apple notarization claim is made. No quarantine flags or global security settings were changed. No requirement was submitted, no research/agent execution was started, and Automatic Evolution was not enabled for this demonstration. Automatic prefill was not retried live here; its unavailable/permission cases are covered by isolated tests.
