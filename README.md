# Greyhaven — railway adventure prototype

A small browser-game prototype using React, TypeScript, Vite, Phaser 4 and Jest.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Use WASD or arrow keys to move and E to interact. Walk into TICKETS, choose a free destination with the arrow keys or W/S, and press E to confirm. Press Esc to leave. Use the timetable to find your train, then walk up to it once it stops. Eastbound departures are on the hour and westbound departures are on the half hour. Trains start their approach ten game minutes before departure.

To start the mystery, read the Greyhaven noticeboard near Mara. The field notebook tracks the signal investigation through Brackwater to Black Reef. Collect ward stones with E. Face a cultist or shade and press E to spend one stone, and save two to seal the altar once you have read the tide manifest.

## Tests and production build

```bash
npm test
npm run build
```

## Included

- Five handcrafted towns linked by rail, with clues leading to the Cthulhu ritual at Black Reef
- Player movement, camera follow, world bounds and Arcade Physics collisions
- Directional interactions with an NPC, noticeboards and collectible items
- North-edge railways, trains that roll into platforms, free tickets, and walk-on boarding
- React HUD with field report and inventory
- Inventory and railway rules isolated from Phaser and covered by Jest tests

## Structure

- `src/app`: React shell and HUD
- `src/game`: Phaser integration, shared session, town layouts and journey scene
- `src/domain`: framework-independent inventory, clock and railway logic

Art is deliberately primitive placeholder geometry. This milestone is about a playable loop, not final visuals.
