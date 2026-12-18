package com.druidicdata.baseplanner.engine;

import java.io.File;

import com.caoccao.javet.enums.JSRuntimeType;
import com.caoccao.javet.interop.loader.IJavetLibLoadingListener;
import com.caoccao.javet.interop.loader.JavetLibLoader;

/**
 * Where Javet's native library goes: Javet copies the one for this platform out of the jar into a folder of the
 * game instance (not the system temp folder), under one folder per Javet version and one per running game, and
 * loads it from there. Javet removes the folders of games no longer running.
 */
public final class Natives implements IJavetLibLoadingListener {

    private final File dir;

    private Natives(File dir) {
        this.dir = dir;
    }

    /** Call once, before the first engine starts: natives go under {@code root/natives/<javet version>/<process>}. */
    public static void useFolder(File root) {
        File dir = new File(root, "natives" + File.separator + JavetLibLoader.LIB_VERSION);
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IllegalStateException("Cannot make " + dir);
        JavetLibLoader.setLibLoadingListener(new Natives(dir));
    }

    /** A message for platforms Javet has no library for, or null where it has one. */
    public static String unsupported() {
        String os = System.getProperty("os.name", "")
            .toLowerCase();
        String arch = System.getProperty("os.arch", "")
            .toLowerCase();
        boolean arm = arch.contains("aarch64") || arch.contains("arm");
        if (os.contains("win") && arm)
            return "Windows on ARM needs x64 Java (the planner's engine has no ARM64 Windows library).";
        if (!(os.contains("win") || os.contains("linux") || os.contains("mac")))
            return "The planner's engine has no library for " + os + ".";
        if (!(arm || arch.contains("64"))) return "The planner's engine needs 64-bit Java.";
        return null;
    }

    @Override
    public File getLibPath(JSRuntimeType type) {
        return dir;
    }

    @Override
    public boolean isDeploy(JSRuntimeType type) {
        return true;
    }

    @Override
    public boolean isLibInSystemPath(JSRuntimeType type) {
        return false;
    }

    @Override
    public boolean isSuppressingError(JSRuntimeType type) {
        return false;
    }
}
