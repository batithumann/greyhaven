# Greyhaven — Development Roadmap

**Status:** Living document  
**Design reference:** [GDD.md](GDD.md)  
**Decision history:** [DECISIONS.md](DECISIONS.md)

## Goal

Build a small, playable railway adventure: explore compact towns, gather clues, obtain free tickets, wait for scheduled trains, watch a journey, and arrive in another town. Prioritize a coherent experience over adding many systems.

## Working principles

- Deliver small, playable, reviewable increments.
- Preserve continuous, non-grid-locked player movement.
- Keep simulation and game rules independent of Phaser rendering.
- Prefer handcrafted, meaningful towns over large or repetitive maps.
- Verify each milestone with gameplay checks and appropriate Jest tests.
- Treat this roadmap as intended scope, **not** proof that a feature exists in the repository.

## Current baseline

- React, Phaser, and TypeScript with Jest tests for inventory, clock, targeting, tickets, boarding, and travel time.
- Five handcrafted towns (Greyhaven, Northbridge, Eastwick, Brackwater, and Black Reef) with a 320×200 internal viewport and crisp pixel-art scaling.
- Session-scoped world clock and inventory that survive scene switches.
- Continuous WASD and arrow-key movement, camera follow, and Arcade Physics collision.
- Ticket offices, live timetables, walk-on boarding, animated journeys, and a clue trail from the Northbridge station log to the ritual at Black Reef.

## Milestone 1 — Visual foundation and interaction

**Outcome:** A small town that feels readable at Game Boy-inspired scale, without changing the free-movement controls.

- [x] Visually check pixel sharpness at different browser sizes. Checked in Chrome at 390, 768, and 1280 CSS px.
- [x] Use compact town, building, and character proportions.
- [x] Keep movement smooth and diagonal speed normalized.
- [x] Retain the player's cardinal facing after movement stops.
- [x] Interact with targets in front of the player without floating prompts.
- [x] Show conversations and object text in a classic bottom-of-screen dialogue box.
- [x] Pause movement during dialogue and dismiss it with a separate E press.
- [x] Make interactables solid and remove both the item and its collision on pickup.
- [x] Preserve collectibles and inventory behavior.

**Done when:** The player can move freely, face Mara or an object, press E, read dialogue, dismiss it, and collect an item. No floating interaction prompt appears.

## Milestone 2 — World data and shared clock

**Outcome:** Game time and town definitions are reusable across scenes.

- [ ] Extract town data from hard-coded scene setup where useful; support different town sizes.
- [x] Introduce a game-world clock separate from Phaser scene rendering.
- [x] Use **30 real-world minutes per 24-hour game day** (1 game hour = 75 real seconds).
- [x] Display game time unobtrusively.
- [x] Test clock progression, including day rollover and explicit time advancement.
- [x] Define the initial Greyhaven–Northbridge service as route data.
- [ ] Define an initial railway graph and routes as data.

**Done when:** Time advances consistently while exploring, can be advanced programmatically, and survives town scene transitions without resetting.

## Milestone 3 — Tickets and timetables

**Outcome:** The player can plan a train trip from a station.

- [x] Enter the ticket office through its doorway and select Northbridge on a dedicated counter screen.
- [x] Issue free route tickets and show them in the inventory.
- [x] Define fixed, recurring departures at **one-game-hour intervals** for the initial prototype.
- [x] Show the next departure and destination clearly.
- [x] Show the train on the platform during its boarding window and close boarding at departure.
- [x] Board by touching the train with the route ticket. The player waits on board in the town scene until departure.
- [x] Test timetable calculations, including hour/day boundaries.

**Done when:** The player can choose a reachable destination, receive a ticket, see when the relevant train leaves, and board only while boarding is available.

## Milestone 4 — First railway journey

**Outcome:** Travel from Town A to Town B and back through scheduled train service.

- [x] Build a second compact, handcrafted town with its own identity.
- [x] Connect both towns through the railway graph with hourly service in each direction.
- [x] Add a short visible pixel-art train journey (about 6.5 real seconds).
- [x] Advance world time by route duration on travel. The current single-track timetable uses twenty game minutes between neighboring towns.
- [x] Arrive at the destination station with consistent world, inventory, and ticket state. The route ticket is used at departure; other items remain.
- [x] Support the return journey and keep previously collected pickups off the map.
- [x] Test travel time, ticket use, and clock set-on-arrival.

**Verified:** Browser playtests at phone and desktop widths covered a midnight departure and a full round trip, including the Northbridge timetable, ticket use, station arrivals, inventory continuity, and collected items staying off the map.

**Done when:** A player can get a ticket, wait, board, see the train travel, arrive at another town, explore, and return.

## Milestone 5 — Small connected mystery

**Outcome:** The railway journey has a narrative purpose.

- [x] Expand to three handcrafted towns with distinct landmarks.
- [x] Offer Greyhaven and Eastwick as neighboring destinations from Northbridge.
- [x] Link the Northbridge station log to Eastwick's signal keeper and maintenance log.
- [x] Point the Greyhaven noticeboard to the Northbridge station log.
- [x] Record the two logs and Iona's testimony in a field notebook.
- [x] Make both logs unlock Iona's follow-up and a lead back to Greyhaven Depot.
- [x] Let the player follow that lead and record the Eastwick key checkout in Greyhaven.
- [x] Let the player show the checkout to Mara and record her account of the inspection coach.
- [x] Let the player find the inspection report and mark the investigation complete.
- [x] Verify the full walking route, all four scheduled rides, and the investigation ending in Chrome.

**Verified:** A guided browser replay reached the investigation ending from a fresh game using keyboard movement, with shortened platform waits. A separate normal-clock run completed all four train rides, with 52–58 seconds spent waiting at each platform. The final report also fit at 320 CSS pixels.

**Status:** The first three-town investigation is playable from the starting noticeboard to the final report.

## Milestone 6 — The Drowned Star

- [x] Extend the signal case into a cult investigation and locate the summons through the notebook.
- [x] Add Brackwater and Black Reef with return rail services.
- [x] Give the five towns distinctive palettes and detailed station and building artwork.
- [x] Run the railway along the north edge of each town and animate trains arriving and pulling away.
- [x] Stagger eastbound and westbound trains by half an hour so they share each track in turn.
- [x] Add cultists, shades, collectible wards, and a playable altar ending.

**Verified:** A desktop browser run began at the inspection report, traveled through all five towns, checked boarding only after the train stopped, followed the tide manifest, used wards against a cultist and the altar, and returned to Eastwick with the seal recorded.

## Milestone 7 — Railway information offices

- [x] Add walk-in information offices to the five towns.
- [x] Show a counter menu and a railway map with direct connections and the current town highlighted.
- [x] Derive map connections from the route definitions and test reverse-route deduplication.

## Later

- Infection propagation, deeper combat, stealth, and survival pressure while waiting for trains.
- Paid tickets, earning money, fare rules, and ticket inspections.
- Interactive train interiors, passengers, and onboard events.
- Procedural towns, rail networks, and roguelike world generation.
- Complex NPC routines, branching dialogue, and advanced quest systems.

These are possibilities, not committed requirements. Revisit only after the core railway adventure is fun.

## Future playtest focus

Use first-time player feedback to assess clue discoverability and how the platform waits feel.
