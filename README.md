<div align="center">

<img src="./assets/iron.png" alt="Iron, the Opportunity Pet scout" width="96" />

# Opportunity Pet

**Let your pet scout for your next opportunity.**

An open-source desktop companion and opportunity-scouting project for MAH.

[Download MAH](https://mah.bot/download) · [Set Up Opportunity Pet](#source-setup) · [Get Started](#get-started) · [Features](#features) · [Customize & Extend](#customize--extend) · [Contributing](#contributing) · [License & Privacy](#license--privacy) · [Issues](https://github.com/TIEGUO-coder/opportunity-pet/issues) · [MIT](./LICENSE)

<br />

[![Step 1: Download MAH](https://img.shields.io/badge/1._Download_MAH-mah.bot-0A66E6?style=for-the-badge)](https://mah.bot/download)
&nbsp;
[![Step 2: Set Up Opportunity Pet](https://img.shields.io/badge/2._Set_Up_Opportunity_Pet-Source_Setup-111827?style=for-the-badge)](#source-setup)

**MAH is required to use Opportunity Pet.**

<sub>Install MAH and Node.js 22.12+ with npm, then run the one-time source setup below. After initialization, open the generated project in MAH and click <strong>Open Iron</strong>. Routine launches do not need a terminal.</sub>

</div>

Looking for your next project, service to offer or problem worth solving? **Opportunity Pet** brings public requests to your desktop as compact opportunity cards, with source evidence, a practical first deliverable and risks to check. Choose your interests, review a lead and decide what to pursue.

Start with **Iron**, the included animated companion; no photos or personal-pet creation are required. MAH runs daily research in the background. When a lead interests you, choose **Make this happen** to prepare an editable English MAH requirement draft, review the proposal and move the direction forward. You can create your own pet later in MAH.

## Video

https://github.com/user-attachments/assets/ddb2ec7e-aa8b-492b-a4a0-2f354054a282

## Features

| Feature | What you can do |
| --- | --- |
| Daily opportunity scouting | Use MAH's scheduled research to discover public requests and bring the latest results to your desktop. |
| Evidence you can inspect | Read the original request, check when it was reviewed and see the reported demand status, budget evidence and search limitations. |
| A practical first step | Each sourced card explains why the request may fit, suggests a deliverable and highlights risks to check before proceeding. |
| Review or keep scouting | Choose your role and interests, inspect a lead, or skip it and leave optional feedback. |
| A next step in MAH | Choose **Make this happen** to open MAH. Use optional automatic prefill, or paste the copied English draft. Review or edit it, then choose Submit Proposal in MAH. |
| Ready-to-use desktop pet | Start with Iron, the included animated companion. No photos or pet creation are required to begin. |
| Next-step guidance | Read real MAH status to know when to review a proposal, inspect plans, handle input or choose how to start work. Approval and Automatic Evolution stay under your control in MAH. |
| Saved progress | Keep your selected opportunity, preferences and last valid scout results across restarts, with visible offline and cached-result states. |
| Optional personal pet | Create your own companion inside MAH, then bring the completed pet back to your desktop. |

Choose your role and interests, then select **Start scouting**. The pet starts one search immediately and configures daily searches for 9:00 AM in your local timezone. Cards show real results, search progress or an honest empty/blocked state. You can pause daily searches from the card.

<a id="source-setup"></a>

## Source Setup

Install [MAH](https://mah.bot/download), **Node.js 22.12+ with npm**, and **Git**, then run once:

```bash
git clone --depth 1 https://github.com/TIEGUO-coder/opportunity-pet.git OpportunityPet-source
cd OpportunityPet-source && npm run setup
```

Setup creates a new MAH project at **~/Projects/OpportunityPet**, installs locked dependencies and the official Electron npm runtime, and registers **Open Iron**. In MAH, open that generated folder and click **Open Iron** to start the transparent desktop pet. On later days, use the same sidebar entry; no terminal is needed.

Initialization starts no research or agent tasks and leaves Automatic Evolution off. Choose interests and **Start scouting** when you want to use the opportunity library and configure MAH background research.

Automatic requirement prefill is optional. Without local compilation or Accessibility permission, **Make this happen** copies the English draft and opens MAH; the card tells you where to paste it. You submit, approve and choose plan execution in MAH yourself.

This source path does not distribute a custom precompiled `.app`. It does not assert that npm's Electron runtime is notarized or guarantee prompt-free execution under every Mac policy. [Complete setup, requirements and troubleshooting →](docs/source-setup.md)

<details>
<summary>Alternative: existing unnotarized prebuilt beta</summary>

The older **0.1.9-beta.2** app bundle remains available for trusted testers who prefer it. It is not Developer ID signed or Apple notarized. Follow the [English beta first-open guide](docs/beta-first-open.md) for the app-specific **System Settings → Privacy & Security → Open Anyway** confirmation. No Terminal commands or system-wide security changes are needed for that alternative.

[Download the prebuilt beta](https://github.com/TIEGUO-coder/opportunity-pet/releases/tag/mah-beta-v0.1.9-beta.2)

</details>

## Get Started

### 1. Install MAH

[Download MAH](https://mah.bot/download), install it and complete its account setup. Use MAH for scheduled opportunity research, personal-pet creation and agent tasks.

MAH is the required runtime for live research and agent work. Install it, complete its account setup and configure the agent access needed by your tasks. The pet alone can display the included opportunity library; it cannot perform new research without MAH and its agent access. You do not need to create a search schedule yourself.

### 2. Initialize the source project once

Follow [Source Setup](#source-setup). You need Node.js 22.12+, npm and Git for this first step. Keep the original source checkout separate from the generated **~/Projects/OpportunityPet** MAH project. An optional destination can be passed with `npm run setup -- "$HOME/Projects/OpportunityPet-Test"`.

### 3. Open it in MAH

In MAH, choose **Open Project**, select the generated **OpportunityPet** folder printed by setup, and click **Open Iron** in the project sidebar. The registered CLI entry starts the pet with the local Node installation and Electron runtime. Simply downloading the repository does not initialize or launch it.

Start with Iron and choose your role and interests. No photos or personal-pet creation are required. Keep the installed project in place; see the source guide if you change your Node installation.

### 4. Start scouting

Select **Start scouting** after choosing your role and interests, or **Skip and start scouting** for open exploration. Opportunity Pet automatically creates your MAH daily scout, starts the first search immediately and searches again at **9:00 AM in your local timezone**. No manual prompt, schedule or project connection is needed in the ready-to-use project pack. MAH must be signed in with working research agent access; searches use that access.

Iron first picks a sourced opportunity from the bundled opportunity library, using your interests, and brings it back with a scout animation. You do not wait for a new web search. Daily MAH research updates the library in the background. Collection dates remain visible; check whether an older request is still available. **Refresh results** reads progress and existing results without starting another search. While searching, the pet checks progress every 15 seconds; otherwise it checks every five minutes. **Pause daily searches** stops future scheduled searches, while an already-running search may still finish. Changing interests and selecting Start updates the same daily scout and searches for the new interests. Retrying the current selection reuses its first search instead of creating duplicates. [Search details →](docs/daily-scout.md)

### What appears on your desktop?

Downloading only saves files. After you open the project in MAH and click **Open Iron**, first launch loads Iron and shows the role/interest questions. Choose your answers or **Skip and start scouting**; the pet then performs its scout animation and opens a card. You do not need to create a personal pet first.

| Connection state | Card contents |
| --- | --- |
| First search running | A matching opportunity from the daily-collected library, with its original collection date. New research runs in the background. |
| Connected, with qualifying results | A public request returned by your MAH task, with its title, fit rationale, source link, check time, status, suggested deliverable, budget evidence and risks. |
| Connected, with no qualifying results | **No new leads to review**, plus the run's coverage and limitations. |
| Search blocked or results unavailable | Search notes or an unavailable state; any retained results are identified as saved/cached data. |

The MAH results integration is implemented: the pet reads completed search tasks and turns their opportunities into sourced cards. The download includes a curated library of public requests collected by earlier daily searches. Private MAH projects and per-user caches are not bundled. Selecting Start creates the user’s own schedule and first search through the official MAH CLI. Opening the downloaded project alone does not start research.

### 5. Review the results and choose your next step

Open **Read original request** to inspect the source. In **Opportunity details**, review the suggested first deliverable, what still needs validation and the risks. Choose **Not this one. Keep scouting.** to move on, or **Make this happen** to open **Propose a New Requirement** in MAH with the opportunity already filled in. Review or edit the text, then choose **Submit Proposal** yourself.

If MAH is missing, the button opens its download page. Install it, return to the pet and click again; your selection stays saved. With the project open in MAH on macOS, the pet navigates to the requirement form and fills its editable text with the selected opportunity, suggested outcome, source evidence and risks. It does not submit a requirement or start an execution task. Automatic desktop prefill needs a local compiler and Accessibility access for the runtime shown by macOS (**Electron** or **Opportunity Pet**) in System Settings → Privacy & Security → Accessibility. The source app falls back to copying the complete English draft when prefill is unavailable; the card gives paste instructions. Existing draft text is preserved if it differs from this opportunity; finish or clear it before retrying. A success message appears only after the filled text has been read back and Submit Proposal is available. [Requirement handoff details →](docs/requirement-handoff.md)

After handoff, the card shows **Next in MAH**, based on actual task, requirement, plan-delivery and automation readback. It checks every 30 seconds while the card is open; **Refresh progress** checks immediately. A pending review points to Home → Needs Your Help only when that review item is confirmed; otherwise it points to Requirements. Plans and execution guidance appear only after the corresponding state is confirmed. **Open MAH** opens the app; it does not approve, submit or enable automation. If you edited the draft or automatic matching is uncertain, use **Link the MAH record** to choose the actual task or requirement. Daily search settings remain available on the guided card. [Guidance details →](docs/opportunity-progress.md)

## Optional: Create Your Own Pet in MAH

Keep using Iron for opportunity scouting, or choose **Change pet → Create my pet in MAH** to create a personal companion:

1. In the dedicated MAH task, upload 3–5 clear photos of your pet.
2. Review the multi-view appearance preview in MAH and approve it, or ask for changes.
3. After approval, let the MAH agent generate the movements.
4. Opportunity Pet validates the completed pack and imports it automatically.

You can keep exploring opportunities with Iron while your pet is being made. Your selected opportunity and preferences are preserved.

Automatic navigation to the saved task currently uses a macOS Accessibility helper and requires one-time permission plus the target project already open in MAH. If navigation is unavailable, the card shows a retry message. The complete real-photo generation flow still needs end-to-end verification; see the [personal-pet plan](PLAN.md) for current status.

## Development

<a id="for-developers-run-from-source"></a>

<details>
<summary>For developers: run from source</summary>

Use Node.js 22, as configured in the build workflow, and npm. From a terminal:

```bash
git clone https://github.com/TIEGUO-coder/opportunity-pet.git
cd opportunity-pet
npm ci
npm run check
npm start
```

This starts the Electron desktop app. To reopen it later, run `npm start` from the same folder. If Electron's installation download failed, run `npm run install:electron` and try again.

When this checkout is the app component inside a configured MAH project, launch it with:

```bash
npm run start:mah
```

That entry requires a parent MAH project; it does not turn a standalone clone into one. From the managed project's root, the equivalent Project Tools command is `npm --prefix components/app run start:mah`.

To build desktop packages:

```bash
npm run dist
```

Output goes to `release/`. The [desktop build workflow](.github/workflows/build-desktop.yml) builds the platform packages; pushing a version tag triggers its GitHub Release job.

</details>

## Customize & Extend

Use Opportunity Pet as a starting point for the kinds of work you want to discover: digital products, small software tools, creator services or other opportunities backed by a concrete request. Role and interest selections are included in the actual research prompt. Change them in the pet to update what the daily scout looks for.

The current opportunity flow is **review a card → Make this happen → edit the prefilled requirement in MAH → Submit Proposal**. Personal-pet creation runs in a separate task, so it does not replace the opportunity you selected.

For the current workflow and verification status, start with the [current plan](PLAN.md) and [pet-generation pipeline](docs/pet-generation-pipeline.md). Useful extensions include broader platform support, improvements to daily scouting and end-to-end validation of real personal-pet generation.

## Contributing

Bug reports, feature ideas and pull requests are welcome through [GitHub Issues](https://github.com/TIEGUO-coder/opportunity-pet/issues). Useful contributions include clearer onboarding, pet animation improvements, MAH integration, platform support and documentation.

For code changes, run `npm run check` and include relevant verification results. Personal-pet fixture tests verify workflow and asset handling; they do not establish real-photo likeness or successful image generation.

## License & Privacy

Opportunity Pet is released under the [MIT License](LICENSE). The desktop app has no paid Opportunity Pet backend and requires no Opportunity Pet API key. MAH and its configured agent services have their own account requirements and usage limits.

- **Local desktop state:** Preferences, saved opportunities, cached scout results and imported pet assets are stored locally.
- **MAH research and tasks:** Starting scouting creates a daily research schedule and one immediate task in your MAH project, using your selected role and interests. Make this happen fills an editable requirement draft in MAH; the user controls Submit Proposal. Personal-pet photos are uploaded in MAH and processed by its configured agent and image-generation services.
- **Your decisions:** Opportunity cards are starting points for investigation. The included handoff asks the agent to work within its task; it does not authorize publishing, contacting customers or charging money. Example outcomes are labelled and do not promise revenue.
