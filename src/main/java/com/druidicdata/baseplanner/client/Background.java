package com.druidicdata.baseplanner.client;

import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/**
 * One thread for the slow work with a large base's file (packing, writing and reading it: seconds each), so the game
 * does not stop for it. One thing at a time, in order.
 */
final class Background {

    // (started by the game's own thread, so Forge takes it for the client's side too)
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "Base Planner files");
        t.setDaemon(true);
        t.setPriority(Thread.MIN_PRIORITY + 1);
        return t;
    });

    private Background() {}

    static <T> Future<T> run(Callable<T> task) {
        return WORKER.submit(task);
    }
}
