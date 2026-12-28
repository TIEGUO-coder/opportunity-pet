# Opportunity Pet

1. Install MAH from https://mah.bot/download and complete account setup.
2. Unzip OpportunityPet.zip and keep the entire OpportunityPet folder together.
3. In MAH choose Open Project and select this outer folder.
4. Click Open Iron in the project sidebar. Iron and the interest card appear on your desktop. Choose your role and interests, or skip.

No terminal, Node.js installation or npm install is needed for the bundled Mac app. The universal app supports Apple Silicon and Intel Macs.

Choose Start scouting after selecting interests, or Skip and start scouting for open exploration. The pet starts one search immediately and configures daily searches for 9:00 AM in your local timezone through MAH. No manual search schedule is needed. MAH sign-in and research agent access are required. Pause daily searches from the card; an already-running search may still finish. Opening this project alone does not start research. See components/app/docs/daily-scout.md. Your pet can be personalized later through Change pet → Create my pet in MAH.

Keep the app inside runtime/ so it can discover this project. Copying only the app elsewhere loses this automatic binding.

Workbench starts with an empty Tasks list. Plans and Features are already populated in English: fixed Iron → opportunity scouting → real MAH work and a useful result. Personalized Pet and other optional extensions are in Later for downloaders who choose to build them. These are plans, not completed work; opening the project starts no tasks. See docs/architecture/product-roadmap.md.

This project has no author task history, photos, accounts, saved schedules or research cache. Tasks are created only by your own actions, such as Start scouting or submitting work in MAH. Automatic Evolution and release are off. The hidden .project-origin.git folder is this copy's local project remote; keep it with the project.
