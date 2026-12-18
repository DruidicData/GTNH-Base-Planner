# Notes for working on this repo

- Build with JDK 25 running Gradle; set `VERSION=...` when the checkout has no git tag.
- Run `./gradlew build` (it runs spotlessCheck and the engine tests) before committing, and `testJava8` too for
  changes to the engine: Java 8 is supported and must keep working.
- Java 8 bytecode with Jabel: modern syntax is fine, Java 9+ library calls (`List.of`, `Files.readString`...) are not.
- Never change the planner's behaviour here: the generator lives in DruidicData/base-generator, and this mod runs
  its bundled core. Change it there, then update the core here with `tools/update-core.sh`.
- Keep Javet unrelocated (its native code names its Java classes).
