# Source setup — desktop Iron through MAH

This is the primary macOS setup path. It keeps the transparent desktop pet while installing application source and the official Electron npm runtime locally, instead of downloading a custom precompiled Opportunity Pet.app.

## Requirements

- MAH installed from https://mah.bot/download, signed in, with a current CLI that supports project creation and CLI entries.
- Node.js **22.12 or newer**, including npm. Get a supported LTS installer from https://nodejs.org/en/download .
- Git and network access to GitHub and npm. On macOS, the system Git may ask for Command Line Tools; an existing independent Git installation is also supported.

No npm account or Apple Developer membership is required to run this source setup. Xcode Command Line Tools are optional for automatic requirement prefill, but may also be needed for your chosen Git installation.

## One-time initialization

```bash
git clone --depth 1 https://github.com/TIEGUO-coder/opportunity-pet.git OpportunityPet-source
cd OpportunityPet-source && npm run setup
```

The default new MAH project is **~/Projects/OpportunityPet**. If that path already contains an unrelated folder, keep it and choose a different destination:

```bash
npm run setup -- "$HOME/Projects/OpportunityPet-Test"
```

The initializer:

1. Creates an independent MAH Project Git and component repository through the official MAH CLI. Each installation gets its own project identity.
2. Explicitly disables Automatic Evolution and automatic release before providing an entry. Initialization itself does not create research or agent tasks.
3. Installs a clean source snapshot in **components/app**, runs **npm ci**, and installs the locked Electron runtime for the local platform/architecture. It does not rebuild or rebrand Electron.
4. Registers **Open Iron** as an official **cli** entry using MAH's supported **npm** target. A project-local launcher pins the Node executable selected during setup and removes Electron-as-Node mode before starting the pet.
5. Validates the project and prints the exact folder to open in MAH.

Dependency downloads depend on your network; do not assume a fixed one-minute install. On failure, rerun the same setup command. Existing unrelated folders are never overwritten. Rerunning a completed setup preserves application source and user automation choices while refreshing dependencies and the launcher.

## First launch and daily use

1. In MAH choose **Open Project**, then select the initialized **OpportunityPet** folder printed by setup.
2. Click **Open Iron** in the project sidebar. Iron appears as a transparent floating desktop pet.
3. Choose your role and interests, then **Start scouting**. The pet first picks an opportunity from the existing English opportunity library and configures MAH background research, including a first update and a daily **9:00 AM** search in your local timezone. Research uses your MAH agent access and may consume credits.
4. On later days, open MAH and click **Open Iron** again. No terminal command is needed for routine launch.

Opening the project or initializing source setup does not start searches. Automatic Evolution remains off until you choose otherwise in MAH.

## Make this happen

- With a working local compiler and Accessibility permission for the runtime shown by macOS (**Electron** or **Opportunity Pet**), the app can compile its in-process adapter and automatically prefill the editable English MAH requirement draft.
- If compilation, permission or navigation is unavailable, the source app copies the complete English draft to the clipboard and opens MAH. The card says **Your English draft is ready to paste** and directs you to **Home → Propose a New Requirement**. Paste into **Describe your need**, review or edit, then click **Submit Proposal** yourself.
- A different existing MAH draft is never automatically replaced. Click **Make this happen** again if you need to copy the draft again or retry automatic prefill.
- Copying a draft is not recorded as successful prefill or submission. Later guidance still follows confirmed MAH task/requirement records and allows explicit linking after edits.

The pet does not submit proposals, approve requirements, start plan execution or enable Automatic Evolution on your behalf.

## Runtime trust and troubleshooting

Using npm is **not proof of Developer ID signing or Apple notarization**. This project does not claim the installed Electron runtime is notarized, and source setup does not guarantee that every macOS or administrator policy will allow it without a prompt. It does not remove quarantine attributes or disable Gatekeeper. If macOS asks for confirmation, follow Apple's app-specific instructions: https://support.apple.com/en-us/102445 .

Keep the initialized project, its hidden **.mah** launcher/settings, and its adjacent hidden **.opportunity-pet-remotes** directory intact. The installer uses local remotes only; it does not push your project to GitHub. Do not move only the app component. After changing your Node installation, rerun setup with the same project path to refresh its pinned launcher. If MAH cannot locate npm, install Node/npm in a location available to GUI apps and restart MAH.

If **Open Iron** appears to do nothing, inspect **.mah/opportunity-pet-source/launch.log** in the initialized project. Another running Opportunity Pet copy may already own the app's single-instance lock; quit the old copy and retry.

The older [unnotarized prebuilt beta](beta-first-open.md) remains an alternative. Its first-open confirmation is still required when macOS blocks that separate app download.
