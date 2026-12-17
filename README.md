# Opportunity Pet

**Let your pet scout for your next opportunity.**

An open-source desktop-pet project for discovering opportunities, reviewing the evidence and choosing what to pursue with MAH.

[Download MAH](https://mah.bot/download) · [Desktop Releases](https://github.com/TIEGUO-coder/opportunity-pet/releases) · [Get Started](#get-started) · [What Appears on Your Desktop?](#what-appears-on-your-desktop) · [Development Status](#development-status) · [Issues](https://github.com/TIEGUO-coder/opportunity-pet/issues) · [MIT](LICENSE)

> **Download and install MAH to use the full project workflow.** MAH provides the scheduled research and agent execution used by the integrated version of Opportunity Pet. A desktop pet displaying built-in ideas is only a demo; it is not performing live opportunity searches.
>
> **Public version status — December 17, 2026:** The code on this repository's public `main` branch and the published `v0.1.2` app downloads are earlier demos. The newer daily-scout connection, default-Iron onboarding and personal-pet creation in MAH have not been published here. Installing MAH alone does not add those features to the old demo.

Looking for a project to build, a service to offer or a problem worth solving? Opportunity Pet's intended workflow is simple: a pet brings an opportunity to your desktop, you inspect the evidence and decide whether to keep scouting or continue the work in MAH.

## Video

<!-- Reserved for a new video of the current product. -->

## Features and Availability

| Capability | Public demo | Newer development version |
| --- | --- | --- |
| Animated desktop pet | Included sample pet and desktop animations | Iron is loaded by default |
| Opportunity cards | Built-in example ideas | Examples until a daily scout is connected; MAH research results after connection |
| Inspect a lead | Idea summary, suggested first step, evidence to collect and risks | Public-source links, check times, demand status, budget evidence and search limitations |
| Continue work | Marks a card and prepares a text brief for manual use | Supported macOS setups can submit an opportunity task in MAH |
| Personal pet | Legacy setup interface | Optional **Change pet → Create my pet in MAH** workflow |
| Live research | Not connected | Requires MAH and a configured scout schedule in your own project |

The development version's MAH integration is not included in the current public downloads. It is not yet a complete first-install experience: configuring a new user's scout still requires setup in MAH.

## Get Started

### 1. Install MAH

[Download MAH](https://mah.bot/download), install it and complete its account setup. Live research and agent work require MAH and the agent access needed by those tasks.

The old demo can open and show its sample pet without MAH. That limited preview does not provide the full opportunity-scouting workflow.

### 2. Choose what to download

- **Repository ZIP / Git clone:** Source files. Downloading or unzipping them does not start an app or create a desktop card. Use the source commands below.
- **Desktop app from [Releases](https://github.com/TIEGUO-coder/opportunity-pet/releases):** Install the build for your system, then open **Opportunity Pet**. The currently published `v0.1.2` installers are legacy demo builds.

Installing Opportunity Pet does not automatically launch it when you start MAH. This repository download does not include a preconfigured personal MAH project or search schedule.

### 3. Explore the public demo

On a fresh launch, the current public source opens the pet setup interface. Choose **Use Iron sample** to use the included character without generating a personal pet. The pet performs a short scouting animation and displays a built-in opportunity card.

The current public app release has an older setup interface and may use different labels. Its cards are also built-in examples, not live searches.

## What Appears on Your Desktop?

**Nothing appears merely because you downloaded the repository.** A pet window appears only after you launch the app or start the source code.

For the current public source, the sequence is:

1. Download source or install an app.
2. Launch Opportunity Pet.
3. Choose the sample pet in setup.
4. The scouting animation runs, then an example card appears.

The public source cycles through ideas including:

| Example | What the card is about |
| --- | --- |
| **Creator Store Launch Kit** | Help a creator package an existing asset into product copy, delivery files, an FAQ and launch material. |
| **Review Rescue Inbox** | Explore a service that helps local businesses prepare replies to customer reviews. |
| **Resale Listing Polisher** | Explore improving second-hand listing titles, descriptions and condition checklists. |

A card contains an idea title, summary, suggested first experiment, evidence to investigate and risks. Approval and brief controls in the legacy demo do not submit a live MAH task. Any example sales or revenue shown in that demo are illustrative, not verified business results.

The newer development version starts with Iron, asks about your role and interests, and offers **Skip for now**. Its first card depends on the connection:

- **No scout connected:** A labelled example idea.
- **Connected with results:** A public request returned by your MAH scout, with sources, dates and evidence.
- **Connected with no matches:** **No new leads to review**, with coverage and limitations.
- **Search blocked or unavailable:** A visible search status; retained results are identified as saved or cached data.

Those development-version screens are not the experience shipped by the current public download.

## Development Status

The integrated workflow under development is:

**Install MAH → launch the pet → connect your own MAH scout → review opportunities → continue a chosen opportunity in a MAH task.**

The pet reads the scout's completed results; **Refresh results** is a results refresh, not a new search. A search may return no qualifying opportunities. A new user's schedule is not created automatically.

Personal-pet creation is an optional branch of that workflow. It takes place in MAH: upload 3–5 photos, review and approve an appearance preview, then generate movements. A completed pack must pass validation before the desktop imports it. Full real-photo generation still requires end-to-end verification. It is not the required first step for opportunity discovery.

## Run the Public Source

Use Node.js 22 and npm:

```bash
git clone https://github.com/TIEGUO-coder/opportunity-pet.git
cd opportunity-pet
npm ci
npm run prepare:assets
npm run check
npm start
```

If Electron's installation download failed, run `npm run install:electron` and retry `npm start`.

These commands run the code currently published in the repository; they do not download the unpublished MAH integration.

## Customize and Contribute

Bug reports, onboarding feedback and contributions are welcome through [GitHub Issues](https://github.com/TIEGUO-coder/opportunity-pet/issues).

Please distinguish public-demo behavior from development plans when reporting an issue. For code changes, include the relevant verification results.

## Screenshots

<!-- Updated screenshots will be placed here after the current product flow is published. -->

## License and Privacy

Opportunity Pet is released under the [MIT License](LICENSE). The desktop app requires no Opportunity Pet API key. MAH and its configured agent services have their own account requirements and usage limits.

The public demo saves its pet configuration locally. Its legacy photo-generation controls can invoke the user's configured Codex setup. The newer personal-pet flow moves photo upload and processing into MAH and its configured services; that flow is not included in the current public downloads.

Built-in opportunity cards and sales previews are examples. Review original evidence, scope and payment terms before acting on any opportunity.
