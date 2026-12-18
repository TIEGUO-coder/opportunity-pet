# Ready-to-open MAH project pack

## User flow

1. Install MAH and finish its account setup.
2. Download the named **OpportunityPet.zip** release asset and extract it.
3. In MAH choose **Open Project**, selecting the outer **OpportunityPet** folder.
4. Click **Open Iron** in the project sidebar. The bundled Mac program opens on the desktop with Iron and the role/interest card. Choose your role and interests or skip; personal-pet creation is not required.
5. Choose **Start scouting** (or **Skip and start scouting**). The pet creates a daily 9:00 AM local-time scout and starts the first search immediately using your MAH agent access. No manual schedule configuration is required. Opening the project alone does not start research, pet generation or Evolution. Daily searches can be paused in the card.

The Mac program includes Apple Silicon and Intel runtime slices. End users do not need Node.js, npm or a terminal. It is ad-hoc signed, not notarized; macOS may require first-open approval. Windows and Linux ready-to-open project packs are not included in this release.

Keep the complete extracted folder together. The app discovers the enclosing `.mah-project/project.json` when launched inside `runtime/`. Moving only the app elsewhere loses this automatic project binding.

## What the ZIP contains

- A clean Project Git with an officially initialized empty coordination snapshot.
- A local, relative `.project-origin.git` for that copy's Project Git operations.
- Project metadata and the **Open Iron** entry, registered through the MAH CLI.
- `components/app`: the pinned public application source with an independent Git, matching the source commit in `bundle-manifest.json`.
- `runtime/Opportunity Pet.app`: the universal desktop program, with its Electron runtime and production dependencies included.

No author account, machine membership, photos, task artifacts, scout schedule, research cache or personal `.mah` directory is copied. The static coordination anchor contains only its schema version and sharing generation. Automatic Evolution and automatic release are disabled. Open one working copy at a time; copies of the same project pack carry the same project identity.

## Building and checking

From a committed application source checkout with development dependencies installed, on macOS:

```bash
npm run dist:dir -- --mac --universal
npm run bundle:mah
ditto -x -k release/OpportunityPet.zip /tmp/opportunity-pet-check
node scripts/verify-mah-project.js /tmp/opportunity-pet-check/OpportunityPet
```

The builder checks the compiled app's version and main entry against the pinned source. It restores the Project Git from `distribution/mah-project-seed.bundle`, creates a local relative remote, preserves executable/symlink metadata and writes a SHA-256 checksum.

The verifier checks the extracted layout, both native architectures, portable app-to-project binding, source identity, local remote, paired coordination reference, default Iron and the absence of personal runtime data. Native MAH `project validate`, `project open` and entry launch are additional acceptance checks on a machine with MAH installed; schema/layout checks alone are not a desktop-launch claim.

The `Publish ready-to-open MAH project` workflow builds, extracts, verifies and publishes the named asset when a `mah-v*` tag is pushed. Ordinary source archives are not a replacement for that asset.

## Maintaining the seed

The template entry was created with MAH's official `project entry register`; its empty coordination snapshot was initialized with official `project repair-local`. The seed has no tasks or personal identity. Keep the tracked template bytes consistent with the seed's main commit. Changing a template requires regenerating and validating its paired project/coordination snapshot through MAH before export; do not fabricate coordination records or copy a developer's live project history.
