# Signed and notarized Mac releases

Status: the signing and verification pipeline is prepared. No signed/notarized replacement has been published until real Apple credentials are installed and all checks pass.

## What the owner must provide

1. An active Apple Developer Program membership with access to create a **Developer ID Application** certificate. Apple Distribution and Developer ID Installer certificates do not sign this app for direct download.
2. A Developer ID Application certificate **and its matching private key** installed in the build Mac's Keychain. A `.cer` alone is insufficient if its private key was created on another computer. For GitHub Actions, export that identity as a password-protected `.p12` and store it in repository Actions secrets; never commit it or paste it in chat.
3. Notarization credentials. Locally, create a Keychain profile with `xcrun notarytool store-credentials OpportunityPetNotary` and enter account information in the interactive prompts. Use an Apple app-specific password, not the account login password. The profile name is safe to share; the password/private key is not. An App Store Connect API key is also supported by electron-builder.

Certificate creation, account login, 2FA, enrollment payments and acceptance of Apple agreements remain owner-operated.

Apple reference: https://developer.apple.com/help/account/certificates/create-developer-id-certificates/

## Local release

Install the signing identity into Keychain and make its private key available for codesign. Then set `APPLE_KEYCHAIN_PROFILE=OpportunityPetNotary` in the build shell. If needed, set `APPLE_KEYCHAIN` to the appropriate Keychain path. No password needs to appear in command arguments or source files.

Run `npm run dist:dir:signed -- --mac --universal`. This uses the dedicated signed configuration with mandatory signing, Hardened Runtime, the JIT entitlement required by Electron, signing of the native navigator/module, and Apple notarization. There is no fallback to an unsigned or ad-hoc release.

Run `node scripts/verify-mac-release.js 'release/mac-universal/Opportunity Pet.app'`.

Create the project ZIP with `REQUIRE_NOTARIZED_RELEASE=1 npm run bundle:mah`. Packaging preserves the app's signature and notarization ticket; it must never ad-hoc re-sign the copied app. Extract the final ZIP into a fresh folder and run `REQUIRE_NOTARIZED_RELEASE=1 node scripts/verify-mah-project.js /path/to/OpportunityPet`.

## GitHub Actions secrets

Configure these repository secrets at https://github.com/TIEGUO-coder/opportunity-pet/settings/secrets/actions :

| Secret | Value entered by the owner |
| --- | --- |
| `CSC_LINK` | Base64 of the password-protected Developer ID Application `.p12` |
| `CSC_KEY_PASSWORD` | Password protecting that `.p12` |
| `APPLE_ID` | Apple account used for notarization |
| `APPLE_APP_SPECIFIC_PASSWORD` | App-specific password created for notarization |
| `APPLE_TEAM_ID` | Developer team ID |

Do not send these secret values in chat. The workflows read them only in the signing job. Missing credentials fail before packaging. The manual MAH workflow run produces a verified artifact without publishing it; after it passes, create a new `mah-v…` tag to publish. Never replace an existing release asset with an unverified package.

## Release checks

The app must pass deep/strict codesign verification, have the expected bundle ID and Developer ID team, enable Hardened Runtime, pass `stapler validate`, and be accepted by Gatekeeper as `Notarized Developer ID`. These checks run before and after project packaging and after ZIP extraction.

Then test a browser download of the published ZIP on another supported Mac, preferably one that has never opened this application. Check app launch, MAH project binding, native-module loading, and optional Accessibility prefill. Notarization does not remove macOS's normal first-launch confirmation or optional Accessibility consent.
