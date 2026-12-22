# Opportunity Pet 0.1.9-beta.2 — Unnotarized Beta

This prerelease is for small-group testing. It is **not Developer ID signed or notarized by Apple**. The app has an ad-hoc integrity signature only; this is not an Apple-verified developer identity. macOS may block the first launch. Continue only if you trust this repository and the downloaded package. The beta does not require an Apple Developer membership for testers.

## Download

Download **OpportunityPet-beta.zip** and optionally **OpportunityPet-beta.zip.sha256** from this release. The automatic source-code archives do not contain the ready-to-open desktop runtime. The project pack contains a universal Mac app for Apple Silicon and Intel, the English opportunity library, and the in-app MAH requirement-prefill fix.

## Install and launch

1. Install [MAH](https://mah.bot/download), sign in and complete account setup.
2. Extract **OpportunityPet-beta.zip**. Keep the entire **OpportunityPet** folder together in a location you can keep using.
3. In MAH, choose **Open Project**, select the outer **OpportunityPet** folder, then click **Open Iron** in the project sidebar.
4. If macOS blocks **Opportunity Pet.app** because Apple cannot verify it, follow the first-open steps below.

## First open on macOS

For this trusted beta, use Apple's app-specific first-open confirmation:

1. Attempt to open **Opportunity Pet.app** once. If the warning offers **Done** and **Move to Trash**, choose **Done**.
2. Open **System Settings → Privacy & Security**. Scroll to the security section and find the message about **Opportunity Pet** being blocked.
3. Click **Open Anyway**. Authenticate if macOS asks, then confirm **Open** in the next dialog.
4. Return to MAH and click **Open Iron** again if the pet has not appeared.

macOS normally remembers the exception for that application. A changed build may require another confirmation. If this option is unavailable on a managed Mac, ask its administrator. If macOS says the app **will damage your computer** or **is damaged**, stop and report the exact message; these steps are for the unverified-developer/notarization warning only.

[Apple's official first-open instructions](https://support.apple.com/en-us/102445)

No Terminal commands or system-wide security changes are required. This confirmation does not mean Apple has reviewed or notarized this beta.

## Use the beta

- Choose your role and interests, then **Start scouting**. Iron first picks from the daily-collected opportunity library. Source links and original collection dates stay visible.
- Start also configures MAH background research, including a first update and daily searches at **9:00 AM** in your local timezone. This research uses your MAH agent access and may consume credits. Opening the project alone does not start it. You can pause future daily searches from the card.
- **Make this happen** prepares an editable English **Propose a New Requirement** draft in MAH. For automatic prefill, allow this installed copy of **Opportunity Pet** in **System Settings → Privacy & Security → Accessibility**, then retry. This is a separate permission from first-open confirmation.
- Review or edit the draft yourself. **Submit Proposal**, approvals, plan execution and **Automatic Evolution** remain under your control in MAH. The pet never enables Automatic Evolution for you.
- Keep the app inside **runtime/** so it can find the project. Do not move only the app into Applications. Keep one copy of this project open in MAH at a time.

A copy of this guide is included at **runtime/FIRST_OPEN.md**. Report problems at https://github.com/TIEGUO-coder/opportunity-pet/issues with your macOS version, Mac chip type, beta version and exact error message. Do not include passwords or private account information.
