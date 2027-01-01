# GTNH Base Planner (mod)

The [GTNH base planner](https://github.com/DruidicData/base-generator) inside the game. Design a base without leaving
GT New Horizons, place it in your world, and hand it to Schematica or WorldEdit, with no browser, no links, and no
file names or coordinates to type.

This is an **optional add-on** for GT New Horizons 2.9 (Minecraft 1.7.10). It isn't part of the pack. It adds no
blocks, items or recipes and changes no pack settings, so you can add it to an existing world, or take it out, at any
time.

> The whole planner is here: every setting, the materials list, NEI, saved plans and share links, a 3D view, placing in
> the world, Schematica and WorldEdit, and an optional server half (WorldEdit on a dedicated server, and Build now).
> Please report problems in Issues.

**New to the planner?** The [step-by-step guide](https://github.com/DruidicData/Base-Generator/blob/main/GUIDE.md#step-by-step) shows small
detail, monuments, doors, tunnels, and your own patterns and 3D models, with pictures. It is the same in the game.
This page is about what only the mod does.

## Using it

1. Put the jar in your GTNH instance's `mods` folder. Java 8 and Java 17 to 26 both work.
2. In game, press **B** (rebind it under Controls, "Base Planner") or type `/baseplanner`.
3. The planner looks like the website: the sections down the left (Plan, Floors, Blocks, Details, Light, Rooms,
   Materials, Plans, About, Export), their settings in the middle, and a map of the base on the right, one layer at
   a time (the Layer slider or the mouse wheel over the map), or in **3D** (drag to turn it; the Layer slider cuts
   it away from the top so you can see inside), with its size, height, block count, problems and
   notes underneath (hover them for the list). The settings are the website's own, with the same labels, ranges, choices and help (hover a label,
   or its **i**), shown and hidden by the same rules, and each change does what it does on the website; the base
   is rebuilt as you go. **Plan**, **Details** and **Tiles** are
   pictures, as on the website: click a part of the building or the room, then a setting, and its gallery shows a
   picture of every choice. The gallery takes the map's place (in the panel over the world, the list's); Esc closes
   it, and the left and right arrows go to the next setting. Type in **Find a setting** to search every section. The padlocks keep a setting (or a
   whole section) when you Randomize. **Undo** goes back before the last Randomize.
4. **Randomize** picks a random base that passes the planner's checks (every room reachable and usable, stairs
   between floors, no dark spots), exactly as the website's Randomize button does.
5. **Blocks** shows your theme and its blocks as the game's own items. **Change theme...** lists every theme with
   the stage its blocks need (marked when it's past your **My progress**). Click a part (Walls, Floors, Lights...)
   to choose its block from the pack's blocks: search by name, mod or id, or pick a colour and get the nearest
   blocks first, with the website's filters; tick **Glowing** to make a full block a light with the Architect's
   Glowbrush. **Adapt to my tier** swaps blocks you can't make yet for the nearest you can. Under Walls, Floors,
   Ceilings and the other parts that take one, **Add gradient...** opens the gradient maker: the blocks to blend
   between, the steps, which way it runs, the blend, and a preview; click a step to pick its block by hand.
   **Palette generator...** makes blocks for every part from one colour and a scheme. **Materials** lists every
   block to gather, with counts, stacks and the stage each needs.
   **Rooms** has a small map of the floor: click a room and change it underneath (name, accent and light-bar
   blocks, and from pictures its floor design, centrepiece or a machine to fit). The list finds a room by name, shows
   only the changed ones, and opens a room where you click it; corridors and tunnels share one line. Ctrl-click or **Pick several** changes rooms together, and **Copy look
   to...** gives a room's look to others. Type a width and length to size a room (or its building, or all rooms at
   once), or pick a machine to fit; the walls move and the plot grows to fit. **Light** shows how much of the indoor air is lit enough to stop mobs, by height.
   With **NEI**, point at any block in the planner (a part, the picker, the materials list, a room's swatch, a
   gradient or palette block) and press NEI's Recipe key (**R**) or Usage key (**U**) to see how to make it or
   what it's used in, as in an inventory; right-click does the same (shift + right-click for uses), and works in
   the picker while you type in its search box. Esc in NEI brings you back to the planner as you left it.
6. **Plans** saves the plan under a name, and lists your saved plans to open, duplicate, rename or delete. They
   are the website's own project files, in `baseplanner/plans/` in the instance folder: a project saved on the
   website opens here, and the reverse. **Copy share link** puts the website's share link for the plan on the
   clipboard, to paste in chat or a browser (short: only what differs from the defaults); **Paste share link** opens a link (or a bare code) from the website or
   another player. A plan from a newer planner opens with a note of the settings this version doesn't know.
7. **In the world** (beside Map and 3D) turns the planner into a panel on the left with the game beside it. Once the base
   is placed, it changes in the world (in Schematica, and in WorldEdit's clipboard) as you change the settings.
8. **Place here** closes the screen. The base now follows where you look, with its front towards you: its
   front-centre stands on the block you look at, its main floor level with that block (a basement goes below), and
   it stretches away from you. A yellow box shows its size, a green line the main floor, grey lines the chunk
   borders. The base is turned by the planner itself, so slopes, stairs and ladders face the right way (Schematica's
   own rotate is never used: it breaks ArchitectureCraft slopes).
9. Press **Enter** to lock it. Then the arrow keys move it (as you look), **Page Up** and **Page Down** raise and
   lower it, **R** turns it, **Enter** unlocks it, and **Backspace** stops placing. All of these keys can be
   rebound under Controls, "Base Planner".
10. With **Schematica**, the base is already loaded and in place: its hologram shows where every block goes, and you
   can print it or build by hand. LittleTiles details show in the hologram from Schematica 1.12.9-GTNH (older ones
   draw empty cubes); its printer doesn't place them. Without it, or if your Schematica differs, the file is in
   `schematics/` and a chat line tells you its name.
11. With **WorldEdit**, the locked base is also in your WorldEdit clipboard, with its origin at the placement: press
    **Paste (WorldEdit)** in the planner, or type `//paste -o`. `//undo` takes it back. This works in single player,
   on a LAN you host, and on a dedicated server that has this mod and WorldEdit (the base is sent to the server).
   In single player, undo a paste before you leave the world: after that WorldEdit says "Undo successful" but
   changes nothing. On a server that keeps running, `//undo` still works after you rejoin.
   WorldEdit isn't part of GTNH; add [WorldEdit for GTNH](https://github.com/GTNewHorizons/worldedit-gtnh/releases)
   if you want it.
12. **Build now** (in Export) builds the locked base straight into the world, as `//paste` would: air included, so
   the ground inside the base is cleared. It is for operators (in single player: with cheats on) and, where the
   server allows it, players in creative mode. Spawn protection and claim mods are respected (a refused block is
   left as it is), and replaced chests and machines drop nothing. **Undo last build** puts back what was there.

**Export**, then **Save .schematic**, writes a copy to `schematics/` for loading by hand.

Your current plan is kept in `baseplanner/plan.json` in the instance folder.

**About** has buttons that open the guide in your browser, and the performance settings, kept for your computer in `config/baseplanner-client.cfg`: whether the
base is rebuilt as you change settings (turn it off on a slow computer, then press **Build**), how long to wait
after a change before building, whether the 3D view turns on its own, and the largest base the 3D view draws.

### LittleTiles details in survival

Schematica's printer doesn't place LittleTiles, so the mod does. Build the plain blocks first, by hand or with the
printer. Then, with the base placed and locked, press **Place tiles** in the Export section and walk through it: the
details within 5 blocks are placed from your inventory, and the top left says what is still to go and which blocks are
missing. You pay what the tiles are cut from, by volume; what is left of a block comes back as LittleTiles' own partial
tiles. Partial tiles go first, then what a LittleTiles bag you carry holds, then whole blocks. **Undo last build** takes them back and returns the materials of every block that has not changed since. To go on
another day, **Place where it was** puts the plan back on its last spot.

### Pieces of your own

Under **Tiles**, the centrepiece and the monument have a **Your own** group. It lists the schematics (`.schematic`) and 3D
models (`.obj`, `.stl`, `.vox`) in your schematics folders. Pick one and it stands where a centrepiece or monument would.
The piece is kept in the plan, so a shared plan has it too.

### Your own pattern

The pattern maker is under **Tiles** as on the website: pick **Your own pattern** for a detail, then draw. **Copy code** on the website and paste it in
the box over the grid here, or the other way round, to move a drawing between them.

### Doors that open

A base's LittleTiles doors open once the mod has told LittleTiles where their hinges are. It does so by itself when you
come within 8 blocks, however the base was built. In a world of your own that needs nothing more; on a server, the
server needs the mod too. A door with no room to turn either way stays as it is and says so. Chairs, beds and ladders
work without the mod.

The client works on any server, with or without this mod on it.

## On a server

The mod is optional on a server: put the same jar in the server's `mods` folder to offer WorldEdit's clipboard and
Build now to players who have the mod. Players without it can still join. `config/baseplanner.cfg` sets:

- `worldEditUpload` (true): send a placed base to the player's WorldEdit clipboard. WorldEdit's own permission to
  load schematics decides who may.
- `buildNow` (`creative`): who may use Build now: `off`, `ops` (operators only) or `creative` (operators and players
  in creative mode).
- `survivalTiles` (`off`): who may use Place tiles, which puts a base's LittleTiles details round the player and takes
  their materials from the inventory: `off`, `ops` or `everyone`. Whoever may use Build now may use it too, and in
  single player you always may. The server needs LittleTiles.
- `blocksPerTick` (2000): how many blocks Build now and its undo change per tick.
- `maxBaseKB` (32768) and `maxBlocks`: the largest base a player may send. In a single player world its owner may
  always send up to 65536 KB.

Only each player's last build can be undone, and only until the server restarts. Tiles placed with Place tiles can be
undone until the player leaves.

## Why the jar is about 100 MB

The planner is the website's own JavaScript, run by V8 through [Javet](https://github.com/caoccao/Javet), so the game
and the website always build the same base from one plan. V8 is native code: the jar carries its library for each
platform (Windows x64, Linux x64 and arm64, macOS x64 and Apple silicon). At first use the mod copies the one for your
computer into `baseplanner/natives` in the instance folder and loads it from there. The galleries' example pictures
are another 23 MB. Windows on ARM needs x64 Java.

## Building

Gradle needs a full JDK 25 to run (a JRE builds the mod, but the formatting check fails with `NoClassDefFoundError`; after
switching, run it once with `--no-configuration-cache --rerun-tasks`). The mod is built as Java 8 bytecode with GTNH's template (`gtnhconvention`).

```bash
./gradlew build
```

The version comes from the latest git tag. Without one, set it: `VERSION=1.1.0-dev ./gradlew build`.

- `./gradlew test` runs the engine tests on Java 17; `./gradlew testJava8 testJava21 testJava25` on the others.
  They check the engine builds the same `.schematic`, byte for byte, as the planner website for 40 plans, and
  randomizes as the website does.
- `./gradlew test` also checks the placing rules against the planner's turn rule (`FacingTest`).
- `./gradlew runClient -PautotestTiles` tests Place tiles alone, in about 40 seconds: what a survival player pays, gets
  back and is told, with too little, from LittleTiles' bag, with a full inventory, a claim and a block in the way.
- `./gradlew runClient -Pautotest "-PautotestWorks=C:/a.schematic;C:/b.schematic"` builds each base and clicks its doors
  (from both sides), chairs, beds and ladders, puts one of each up again by hand, and undoes it all with a door open.
  It also pastes dirt paths into a hillside with WorldEdit. Add `-PautotestOwn=C:/statue.schematic` (or a 3D model) to
  read that file in as a centrepiece and a monument.
- `./gradlew runClient` (Java 8) and `runClient17`, `runClient21`, `runClient25` start a dev client with
  Schematica, WorldEdit for GTNH and NEI. Add `-Pautotest` and it opens the planner at the main menu, randomizes with a
  fixed seed, saves the base and loads it back with Schematica's reader; changes settings through the screen
  (the floors, the style, a padlock, a value it must refuse) and checks the controls and the rebuilt base; then uses
  the screen with the mouse and keys (a gallery, a number box, a slider, a castle option, Find a setting) and checks
  each change; then the Blocks section (a theme from Change theme..., the Walls from the block
  picker by name, the Floors by colour and glowing, the materials list); then the light levels, a room renamed
  with its own accent and floor design, a gradient on the walls (a step more, a middle block, dithered, a step
  picked by hand) and a palette from a typed colour and another scheme; then it opens every gallery of Plan, Details and Tiles for three random bases, on the full
  screen and in the side panel, and saves some as `menu-*.png`; then it makes a flat creative world, places
  the base in each of the four facings, checks Schematica shows it at the right corner, pastes it with WorldEdit
  (two facings sent through the server half, as on a dedicated server) and compares every block with the
  schematic, builds a base with Build now and compares it, undoes it and checks the ground is as it was, opens the side panel over the world, and right-clicks Stone Bricks in
  the block picker to open NEI's recipe for them and comes back with Esc. It logs `BASEPLANNER AUTOTEST` lines and quits.
- `./gradlew runClient -Pautotest "-PautotestPlans=C:/a.json;C:/b.json"` tests only those plans: each is pasted with
  WorldEdit facing one way and built with Build now facing another, checked block by block (ArchitectureCraft shapes and LittleTiles
  too), photographed (`screenshots/plan-a.png`) and undone. `node tools/plans/make.mjs` writes the plans of three factories and
  prints what to pass; add others to its list.
- To run the same test on a dedicated server: start `./gradlew runServer` with `run/server/server.properties` set to
  `online-mode=false`, `level-type=FLAT`, `generator-settings=2;7,59x1,3x3,2;1;` and `view-distance=15`, and the dev
  player (`Developer`, UUID `a01a21f5-c117-3c1f-b5d0-e055b927f733`) in `ops.json`; then run a client with
  `-Pautotest -PautotestServer=localhost:25565`. It joins the server in place of making a world, and every base
  goes to WorldEdit through the server half.

### The planner core

`src/main/resources/assets/baseplanner/core/` holds the planner core: `planner-core.js` (the website's generator,
bundled), `blocks.json` (the block catalogue), `theme.json` (the website's colours, which the screens are drawn
with) and `core.json` (the planner version, its commit, and the files' SHA-256, which the mod checks at start). They come from the planner repository's `tools/core-bundle`. To update:

```bash
tools/update-core.sh core-v1.37.0
```

or, from a core built locally in a checkout of the planner:

```bash
tools/update-core.sh ../base-generator/tools/core-bundle/out
```

When the core changes, update `src/test/resources/parity.jsonl` from the planner's parity tools too.

### Releasing after a planner update

When the planner website gets a new version, the mod takes it like this:

1. **In the planner repository**, once the website's change is on `main`:
   - If the change means plans build differently on purpose, record the page again, so the checks compare against
     the new website: `node tools/parity/web-schematics.mjs > tools/parity/page-schematics.jsonl` and
     `node tools/parity/web-schematics.mjs --randomize-record > tools/parity/page-randomize.jsonl`, then commit.
     For a change that only touches the page (text, links, layout), skip this.
   - Build and check the core: in `tools/core-bundle`, `npm ci`, `node build.mjs`, `node check.mjs` (it must say
     the core builds the same as the page). The `Core bundle` workflow does the same on every push.
   - Optionally tag `core-vX.Y.Z` (the planner's version): the workflow then publishes the core as a release.
2. **In this repository**, on a branch:
   - `tools/update-core.sh core-vX.Y.Z`, or `tools/update-core.sh ../base-generator/tools/core-bundle/out`.
   - `node tools/parity-fixtures.mjs ../base-generator > src/test/resources/parity.jsonl`, and, if share codes
     changed, `node tools/share-codes.mjs ../base-generator`.
   - If the planner added or changed example pictures, make the mod's (`tools/pictures/README.md`).
   - If the planner added settings, controls or sections, nothing else is needed: the screens are drawn from the
     planner's own settings. Only new tools that aren't settings (a new window, say) need Java.
   - `./gradlew build testJava8` (the engine tests build the same bases, byte for byte, as the website), then the
     dev-client autotest (`./gradlew runClient -Pautotest`, and `runClient17`, `runClient25`), or push and
     let the `Build` workflow run it on all three.
3. **Release**: merge to `main` once the build passes and the jar has been tried in game, then on GitHub draft a
   new release with a new tag `vX.Y.Z` on `main`. The `Release` workflow builds the jar at that version and
   attaches it. A new planner version alone is a patch or minor release of the mod (`v1.0.1`, `v1.1.0`); say in
   the notes which planner version it runs.

## Licence

MIT, as the planner, but for one part: the GT New Horizons emblem among the centrepieces (`emblem.js` in the planner's code) is adapted from the modpack's logo by the GT New Horizons team and is under its licence, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Javet (Apache 2.0) and V8 (BSD) are under their own licences, included in the jar under `META-INF`.
