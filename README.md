# GTNH Base Planner (mod)

The [GTNH base planner](https://github.com/DruidicData/base-generator) inside the game. Design a base without leaving
GT New Horizons, place it in your world, and hand it to Schematica or WorldEdit, with no browser, no links, and no
file names or coordinates to type.

This is an **optional add-on** for GT New Horizons 2.9 (Minecraft 1.7.10). It isn't part of the pack. It adds no
blocks, items or recipes and changes no pack settings, so you can add it to an existing world, or take it out, at any
time.

> **Early development.** This is phase 3 of the planner's
> [mod plan](https://github.com/DruidicData/base-generator/blob/main/MOD-PLAN.md): Randomize, placing in the world,
> and the hand-off to Schematica and (in single player) WorldEdit. The full set of planner controls comes in later
> phases. The screens are drawn in the website's colours.

## Using it

1. Put the jar in your GTNH instance's `mods` folder. Java 8 and Java 17 to 26 both work.
2. In game, press **B** (rebind it under Controls, "Base Planner") or type `/baseplanner`.
3. **Randomize** picks a random base that passes the planner's checks (every room reachable and usable, stairs
   between floors, no dark spots), exactly as the website's Randomize button does.
4. **Place here** closes the screen. The base now follows where you look, with its front towards you: its
   front-centre stands on the block you look at, its main floor level with that block (a basement goes below), and
   it stretches away from you. A yellow box shows its size, a green line the main floor, grey lines the chunk
   borders. The base is turned by the planner itself, so slopes, stairs and ladders face the right way (Schematica's
   own rotate is never used: it breaks ArchitectureCraft slopes).
5. Press **Enter** to lock it. Then the arrow keys move it (as you look), **Page Up** and **Page Down** raise and
   lower it, **R** turns it, **Enter** unlocks it, and **Backspace** stops placing. All of these keys can be
   rebound under Controls, "Base Planner".
6. With **Schematica**, the base is already loaded and in place: its hologram shows where every block goes, and you
   can print it or build by hand. Without it, or if your Schematica differs, the file is in `schematics/` and a chat
   line tells you its name.
7. With **WorldEdit** in single player (or on a LAN you host), the locked base is also in your WorldEdit clipboard,
   with its origin at the placement: press **Paste (WorldEdit)** in the planner, or type `//paste -o`. `//undo`
   takes it back. WorldEdit isn't part of GTNH; add [WorldEdit for GTNH](https://github.com/GTNewHorizons/worldedit-gtnh/releases)
   if you want it. On a dedicated server, WorldEdit needs this mod on the server too, which comes later; use
   Schematica there.

**Save .schematic** still writes a copy to `schematics/` for loading by hand.

Your current plan is kept in `baseplanner/plan.json` in the instance folder.

The client works on any server, with or without this mod on it.

## Why the jar is about 80 MB

The planner is the website's own JavaScript, run by V8 through [Javet](https://github.com/caoccao/Javet), so the game
and the website always build the same base from one plan. V8 is native code: the jar carries its library for each
platform (Windows x64, Linux x64 and arm64, macOS x64 and Apple silicon). At first use the mod copies the one for your
computer into `baseplanner/natives` in the instance folder and loads it from there. Windows on ARM needs x64 Java.

## Building

Gradle needs JDK 25 to run; the mod is built as Java 8 bytecode with GTNH's template (`gtnhconvention`).

```bash
./gradlew build
```

The version comes from the latest git tag. Without one, set it: `VERSION=0.2.0-dev ./gradlew build`.

- `./gradlew test` runs the engine tests on Java 17; `./gradlew testJava8 testJava21 testJava25` on the others.
  They check the engine builds the same `.schematic`, byte for byte, as the planner website for 40 plans, and
  randomizes as the website does.
- `./gradlew test` also checks the placing rules against the planner's turn rule (`FacingTest`).
- `./gradlew runClient` (Java 8) and `runClient17`, `runClient21`, `runClient25` start a dev client with
  Schematica and WorldEdit for GTNH. Add `-Pautotest` and it opens the planner at the main menu, randomizes with a
  fixed seed, saves the base and loads it back with Schematica's reader; then it makes a flat creative world, places
  the base in each of the four facings, checks Schematica shows it at the right corner, pastes it with WorldEdit and
  compares every block with the schematic. It logs `BASEPLANNER AUTOTEST` lines and quits.

### The planner core

`src/main/resources/assets/baseplanner/core/` holds the planner core: `planner-core.js` (the website's generator,
bundled), `blocks.json` (the block catalogue), `theme.json` (the website's colours, which the screens are drawn
with) and `core.json` (the planner version, its commit, and the files' SHA-256, which the mod checks at start). They come from the planner repository's `tools/core-bundle`. To update:

```bash
tools/update-core.sh core-v1.14.1
```

or, from a core built locally in a checkout of the planner:

```bash
tools/update-core.sh ../base-generator/tools/core-bundle/out
```

When the core changes, update `src/test/resources/parity.jsonl` from the planner's parity tools too.

## Licence

MIT, as the planner. Javet (Apache 2.0) and V8 (BSD) are under their own licences, included in the jar under `META-INF`.
