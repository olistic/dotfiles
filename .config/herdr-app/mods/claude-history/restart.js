import { hc, machines, panes, run, setShared, shared, spaces, terminals } from "herdr";
import { sessionRecord } from "./claude.js";
import { mergeInterrupted, track } from "./track.js";

const SNAPSHOT_KEY = "claude-history.running";
const INTERRUPTED_KEY = "claude-history.interrupted";

async function coreStartedAt() {
  const result = await hc(["server", "status", "--json"]);
  return result.code === 0 ? Date.now() - JSON.parse(result.stdout).uptime_ms : null;
}

const spaceOfTab = tab => spaces().find(space => space.tabs.some(candidate => candidate.id === tab));

// Remote terminals are skipped: their session files are on another machine.
const localClaudePanes = () => panes().filter(pane =>
  pane.app === "claude-code" && pane.terminal && !pane.terminal.includes("/"));

async function runningSessions() {
  const found = await Promise.all(localClaudePanes().map(async pane => {
    const record = await sessionRecord(pane.terminal);
    if (!record?.sessionId) return [];
    return [{ id: record.sessionId, pane: pane.pane, tab: pane.tab, space: spaceOfTab(pane.tab)?.id, folder: record.cwd }];
  }));
  return found.flat();
}

function ended(session) {
  const pane = panes().find(candidate => candidate.pane === session.pane);
  if (!pane) return true;
  const live = terminals().some(terminal => terminal.address === pane.terminal && terminal.state === "live");
  return live && pane.app !== "claude-code";
}

async function trackOnce() {
  // Without the layout every pane looks closed, and every session would look ended.
  if (machines().find(machine => machine.name === null)?.layout !== "ready") return;
  const startedAt = await coreStartedAt();
  if (startedAt === null) return;
  const previous = shared(SNAPSHOT_KEY) ?? null;
  const { snapshot, interrupted } = track(previous, await runningSessions(), startedAt, ended);
  if (interrupted.length > 0) setShared(INTERRUPTED_KEY, mergeInterrupted(interruptedSessions(), interrupted));
  // Every setShared re-renders every mod, so write only a change.
  if (JSON.stringify(snapshot) !== JSON.stringify(previous)) setShared(SNAPSHOT_KEY, snapshot);
}

let tracking = null;
let trackAgain = false;

/** Remembers which Claude sessions run where, and which a herdr-core restart closed. */
export function trackRunning() {
  // One pass at a time, or two could each write a snapshot from a different moment.
  if (tracking) {
    trackAgain = true;
    return tracking;
  }
  tracking = (async () => {
    do {
      trackAgain = false;
      await trackOnce();
    } while (trackAgain);
  })().finally(() => { tracking = null; });
  return tracking;
}

/** Sessions a restart closed that nobody has resumed or dismissed yet. */
export const interruptedSessions = () => shared(INTERRUPTED_KEY) ?? [];

export const dismissInterrupted = () => setShared(INTERRUPTED_KEY, []);

const quote = text => `'${text.replace(/'/g, "'\\''")}'`;

/** Resumes each session in its old pane when that holds a shell, else in a new tab. */
export async function resumeInterrupted(sessions) {
  dismissInterrupted();
  await Promise.all(sessions.map(session => {
    const pane = panes().find(candidate => candidate.pane === session.pane);
    // Claude finds a session by the folder it ran in, so the shell has to be there first.
    if (pane?.terminal && pane.program.shell) {
      return hc(["send", pane.terminal, `cd ${quote(session.folder)} && claude --resume ${session.id}`]);
    }
    const space = spaces().some(candidate => candidate.id === session.space) ? session.space : undefined;
    run("tab.new", { space, folder: session.folder, argv: ["claude", "--resume", session.id], focus: false });
    return null;
  }));
}
