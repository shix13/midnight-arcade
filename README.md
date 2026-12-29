# Midnight Arcade

[Arcade](https://shix13.github.io/midnight-arcade/) · [Play Chomp Chums](https://shix13.github.io/midnight-arcade/chomp-chums.html) · [Open the game directly](https://shix13.github.io/midnight-arcade/games/chomp-chums/)

Chomp Chums is a 3D block puzzle with 36 levels, three islands and four endings. Suggested for ages 16+ due to graphic cartoon violence, death and grief. The gentler mode changes the illustrations and effects. Guests keep their full save in local storage. A first-party cookie backs up level results for one year. Clearing site data removes both. The standalone game always uses the guest save.

## Google sign-in

Sign in from the arcade homepage. The first time, you can copy an existing guest game to your account. Signing out restores the separate local guest profile. Wait for **Cloud saved** before switching devices. If two devices play at once, reload when prompted and choose which version to keep. Pending changes are stored in this browser until sync completes. Keeping the cloud copy discards the pending version.

Google authentication uses Firebase Authentication. Each player has one document in Cloud Firestore in Singapore at `chompChums/{uid}`. The database stores the game's save data and a revision ID. The browser uses the public SDK configuration in `docs/firebase-config.js`. To run guest-only, set `window.arcadeConfig = null`. Never add service account keys to this repository.

GitHub Pages deploys the website only. Publish changes to `firestore.rules` separately in Firebase Console. Only the signed-in owner can read or write their document. Guest save data stays local unless the player chooses to copy it.

## Run locally

Open `docs/index.html` or serve `docs/` over HTTP. No build step or package installation is needed. For the game on its own, open `docs/games/chomp-chums/index.html`.

## Maintain the site

GitHub Pages serves the `docs/` directory on `main`. The picker, game page and styles are in `docs/index.html`, `docs/chomp-chums.html` and `docs/arcade.css`. Each game lives in a separate folder under `docs/games/`. Run `node docs/games/chomp-chums/level-maker/verify.js` to check the puzzles.

See the [game guide, audio credits and license notes](docs/games/chomp-chums/README.txt) and the [bundled library licenses](docs/games/chomp-chums/lib/).
