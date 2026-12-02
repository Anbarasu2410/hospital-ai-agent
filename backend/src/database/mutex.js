/**
 * In-process FIFO async mutex to serialize sheet writes (especially booking
 * availability re-checks and status updates) within the single backend instance.
 * Not re-entrant: never call runExclusive inside another runExclusive callback.
 */
export class AsyncMutex {
  constructor() {
    this.queue = Promise.resolve();
  }

  runExclusive(task) {
    const run = this.queue.then(() => task());
    // Keep the queue alive even if a task rejects so subsequent callers still run.
    this.queue = run.catch(() => {});
    return run;
  }
}

export const writeMutex = new AsyncMutex();
