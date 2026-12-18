# GTNH Base Planner (mod)

The [GTNH base planner](https://github.com/DruidicData/base-generator) inside the game. Design a base without leaving
GT New Horizons, then hand it to Schematica, with no browser and no links.

This is an **optional add-on** for GT New Horizons 2.9 (Minecraft 1.7.10). It isn't part of the pack. It adds no
blocks, items or recipes and changes no pack settings, so you can add it to an existing world, or take it out, at any
time.

> **Early development.** This is the phase 2 skeleton from the planner's
> [mod plan](https://github.com/DruidicData/base-generator/blob/main/MOD-PLAN.md): a bare screen with Randomize,
> Build again and Save .schematic. The full set of planner controls, the hologram and the WorldEdit hand-off come in
> later phases.

## Using it

1. Put the jar in your GTNH instance's `mods` folder. Java 8 and Java 17 to 26 both work.
2. In game, press **B** (rebind it under Controls, "Base Planner") or type `/baseplanner`.
3. **Randomize** picks a random base that passes the planner's checks (every room reachable and usable, stairs
   between floors, no dark spots), exactly as the website's Randomize button does.
4. **Save .schematic** writes it to the `schematics` folder of your instance. Open Schematica's Load screen and pick
   it.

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

The version comes from the latest git tag. Without one, set it: `VERSION=0.1.0-dev ./gradlew build`.

- `./gradlew test` runs the engine tests on Java 17; `./gradlew testJava8 testJava21 testJava25` on the others.
  They check the engine builds the same `.schematic`, byte for byte, as the planner website for 40 plans, and
  randomizes as the website does.
- `./gradlew runClient` (Java 8) and `runClient17`, `runClient21`, `runClient25` start a dev client. Add
  `-Pautotest` and it opens the planner at the main menu, randomizes with a fixed seed, saves the base, loads it
  back with Schematica's reader, logs `BASEPLANNER AUTOTEST` lines, and quits.

### The planner core

`src/main/resources/assets/baseplanner/core/` holds the planner core: `planner-core.js` (the website's generator,
bundled), `blocks.json` (the block catalogue) and `core.json` (the planner version, its commit, and the files'
SHA-256, which the mod checks at start). They come from the planner repository's `tools/core-bundle`. To update:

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
