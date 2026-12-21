// The core's start time is computed from its uptime, so it wobbles by the time the read took.
const SAME_CORE_MS = 60000;

/**
 * Folds the Claude sessions running now into those remembered from before.
 * `previous`: the last snapshot, { coreStartedAt, sessions }, or null.
 * `running`: sessions now, as { id, pane, tab, space, folder }.
 * `ended(session)`: the person ended it: its pane is gone, or its terminal lives on without Claude.
 * Returns the snapshot to remember and the sessions a core restart closed.
 */
export function track(previous, running, coreStartedAt, ended) {
  const runningIds = new Set(running.map(session => session.id));
  const gone = (previous?.sessions ?? []).filter(session => !runningIds.has(session.id));
  if (previous && coreStartedAt > previous.coreStartedAt + SAME_CORE_MS) {
    return { snapshot: { coreStartedAt, sessions: running }, interrupted: gone };
  }
  // A Claude whose terminal is going down with the core is not ended: keep it until the restart shows.
  const kept = gone.filter(session => !ended(session));
  const startedAt = previous?.coreStartedAt ?? coreStartedAt;
  return { snapshot: { coreStartedAt: startedAt, sessions: [...running, ...kept] }, interrupted: [] };
}

/** Adds newly interrupted sessions to those still waiting, once each. */
export function mergeInterrupted(waiting, interrupted) {
  const ids = new Set(interrupted.map(session => session.id));
  return [...waiting.filter(session => !ids.has(session.id)), ...interrupted];
}
