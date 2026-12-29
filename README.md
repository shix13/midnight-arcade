# Midnight Arcade

[Play Chomp Chums](https://shix13.github.io/midnight-arcade/) · [Open the game directly](https://shix13.github.io/midnight-arcade/games/chomp-chums/)

Chomp Chums is a 3D block puzzle with 36 levels, three islands and four endings. Suggested for ages 16+ due to graphic cartoon violence, death and grief. The gentler mode changes the illustrations and effects. Progress is saved in the current browser.

## Run locally

Open `docs/index.html` or serve `docs/` over HTTP. No build step or package installation is needed. For the game on its own, open `docs/games/chomp-chums/index.html`.

## Maintain the site

GitHub Pages serves the `docs/` directory on `main`. The arcade frame and controls are in `docs/index.html` and `docs/arcade.css`. Each game lives in a separate folder under `docs/games/`. Run `node docs/games/chomp-chums/level-maker/verify.js` to check the puzzles.

See the [game guide, audio credits and license notes](docs/games/chomp-chums/README.txt) and the [bundled library licenses](docs/games/chomp-chums/lib/).
