import { agents, hc, home, readTextFile, run, spaces } from "herdr";
import { tabNameFor } from "./tab-name.js";

// Terminal address → the title last acted on; undefined asks for another look.
const seenTitles = new Map();

async function sessionRecord(address) {
  const result = await hc(["get", address, "--json"]);
  if (result.code !== 0) return null;
  const pid = JSON.parse(result.stdout).foreground?.pid;
  const text = pid && await readTextFile(`${home()}/.claude/sessions/${pid}.json`);
  return text ? JSON.parse(text) : null;
}

const findTab = id => spaces().flatMap(space => space.tabs).find(tab => tab.id === id);

/**
 * Names each Claude's tab after its session's /rename name, so the name outlives Claude.
 * Cheap to call often: it reads a session only when its terminal title changes, which /rename does.
 */
export function syncTabNames(cx) {
  for (const agent of agents()) {
    // Another machine's session files are not at this home.
    if (agent.app !== "claude-code" || agent.address.includes("/")) continue;
    if (seenTitles.get(agent.address) === agent.title) continue;
    const firstSeen = !seenTitles.has(agent.address);
    seenTitles.set(agent.address, agent.title);
    cx.spawn(async () => {
      const record = await sessionRecord(agent.address);
      // The title can change before Claude saves the session file; look again next time.
      if (record?.nameSource === "user" && record.name !== agent.title) seenTitles.set(agent.address, undefined);
      const tab = findTab(agent.tab);
      const name = tab && tabNameFor(record, tab, firstSeen);
      if (name) run("tab.rename", { id: agent.tab, name });
    });
  }
}
