
plugins {
    id("com.gtnewhorizons.gtnhconvention")
}

tasks.test {
    useJUnitPlatform()
    testLogging { events("passed", "failed"); showStandardStreams = false; exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL }
}

// the engine tests again on each other Java the mod supports (test itself runs on the build's Java 17):
// ./gradlew testJava8 testJava21 testJava25
for (v in listOf(8, 21, 25)) {
    tasks.register<Test>("testJava$v") {
        description = "Runs the engine tests on Java $v."
        group = "verification"
        testClassesDirs = sourceSets["test"].output.classesDirs
        classpath = sourceSets["test"].runtimeClasspath
        useJUnitPlatform()
        javaLauncher.set(javaToolchains.launcherFor { languageVersion.set(JavaLanguageVersion.of(v)) })
        testLogging { events("passed", "failed"); exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL }
    }
}

// ./gradlew runClient -Pautotest: the dev client opens the planner at the main menu, randomizes, saves a schematic
// and quits (see AutoTest.java)
// ./gradlew runClient -PautotestTiles: only Place tiles is tested (see TilesTest.java)
if (project.hasProperty("autotestTiles")) {
    tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.tiles", "true") }
}
// ./gradlew runClient -PautotestBig=C:/some.schematic: only sends that schematic to Build now (see BigTest.java)
project.findProperty("autotestBig")?.let { file ->
    tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.big", file.toString()) }
}
// ./gradlew runClient -PautotestWorks=C:/a.schematic: clicks every door, chair, bed and ladder of it (see WorksTest.java)
project.findProperty("autotestWorks")?.let { files ->
    tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.works", files.toString()) }
}
// -PautotestOwn=C:/statue.schematic beside it: also reads that file in as a centrepiece and a monument
project.findProperty("autotestOwn")?.let { file ->
    tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.own", file.toString()) }
}
if (project.hasProperty("autotest")) {
    tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest", "true") }
    // -PautotestMenus: only the picture menus of Plan, Details and Tiles, in about two minutes
    if (project.hasProperty("autotestMenus")) {
        tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.menus", "true") }
    }
    // -PautotestPlans=C:/a.json;C:/b.json: only those plans (see tools/plans/make.mjs), pasted facing one way, then
    // built facing another and undone, each with a picture (screenshots/plan-<file>.png)
    project.findProperty("autotestPlans")?.let { files ->
        tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.plans", files.toString()) }
    }
    // -PautotestCycles=25: Build now and its undo that many times over, while the far chunks unload
    project.findProperty("autotestCycles")?.let { n ->
        tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.cycles", n.toString()) }
    }
    // -PautotestServer=localhost:25565: the client tests on that dedicated server instead of a world of its own
    project.findProperty("autotestServer")?.let { server ->
        tasks.withType<JavaExec>().configureEach { systemProperty("baseplanner.autotest.server", server.toString()) }
    }
}
