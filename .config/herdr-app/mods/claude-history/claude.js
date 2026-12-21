import { exec, hc, home, readTextFile } from "herdr";

const TAIL_BYTES = 262144;
const HEAD_BYTES = 65536;
const TITLE_LENGTH = 80;

/** Claude stores a folder's sessions under ~/.claude/projects, with every non-alphanumeric character as "-". */
export function projectDirectory(folder) {
  return `${home()}/.claude/projects/${folder.replace(/[^a-zA-Z0-9]/g, "-")}`;
}

/** Session ids of Claude processes that are still alive, from ~/.claude/sessions/<pid>.json. */
export async function liveSessionIds() {
  const script = 'for f in "$1"/*.json; do [ -f "$f" ] && cat "$f" && echo; done';
  const result = await exec("/bin/sh", ["-c", script, "sh", `${home()}/.claude/sessions`]);
  const records = result.stdout.split("\n").flatMap(line => {
    try { return [JSON.parse(line)]; } catch { return []; }
  }).filter(record => record.pid && record.sessionId);
  if (records.length === 0) return new Set();
  // A crashed Claude leaves its file behind, so only running pids count.
  const processes = await exec("ps", ["-o", "pid=", "-p", records.map(record => record.pid).join(",")]);
  const alive = new Set(processes.stdout.split(/\s+/).filter(Boolean).map(Number));
  return new Set(records.filter(record => alive.has(record.pid)).map(record => record.sessionId));
}

/** Every session file in these folders, newest first: { id, folder, path, modified (ms) }. */
export async function sessionFiles(folders) {
  const script = 'for d in "$@"; do stat -f "%m %N" "$d"/*.jsonl 2>/dev/null; done; true';
  const directories = folders.map(projectDirectory);
  const byDirectory = new Map(folders.map((folder, i) => [directories[i], folder]));
  const result = await exec("/bin/sh", ["-c", script, "sh", ...directories]);
  return result.stdout.split("\n").flatMap(line => {
    const match = line.match(/^(\d+) (.+\/([0-9a-f-]{36})\.jsonl)$/);
    if (!match) return [];
    const path = match[2];
    const folder = byDirectory.get(path.slice(0, path.lastIndexOf("/")));
    return [{ id: match[3], folder, path, modified: Number(match[1]) * 1000 }];
  }).sort((a, b) => b.modified - a.modified);
}

function parseLines(text) {
  return text.split("\n").flatMap(line => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
}

function firstPrompt(records) {
  for (const record of records) {
    if (record.type !== "user" || record.isMeta) continue;
    const content = record.message?.content;
    const text = typeof content === "string" ? content : content?.find?.(part => part.type === "text")?.text;
    if (text && !text.startsWith("<")) return text;
  }
  return null;
}

/** The session's name: its /rename title, else Claude's own title, else its first prompt. */
export async function sessionTitle(path) {
  const tail = parseLines((await exec("tail", ["-c", String(TAIL_BYTES), path])).stdout);
  const latest = type => tail.findLast(record => record.type === type);
  let title = latest("custom-title")?.customTitle ?? latest("ai-title")?.aiTitle;
  if (!title) title = firstPrompt(parseLines((await exec("head", ["-c", String(HEAD_BYTES), path])).stdout));
  return title ? title.replace(/\s+/g, " ").trim().slice(0, TITLE_LENGTH) : null;
}

/** The ~/.claude/sessions/<pid>.json of the Claude in a terminal of this computer, or null. */
export async function sessionRecord(terminal) {
  const result = await hc(["get", terminal, "--json"]);
  if (result.code !== 0) return null;
  const pid = JSON.parse(result.stdout).foreground?.pid;
  const text = pid && await readTextFile(`${home()}/.claude/sessions/${pid}.json`);
  return text ? JSON.parse(text) : null;
}
