/**
 * The name to give a Claude's tab, or null to leave the tab alone.
 * `record` is the session's ~/.claude/sessions/<pid>.json; `tab` its Herdr tab.
 * `firstSeen`: the mod has not watched this terminal before, as after Herdr starts.
 */
export function tabNameFor(record, tab, firstSeen) {
  // Only /rename counts: Claude's automatic titles change on their own and would churn the tab.
  if (record?.nameSource !== "user" || !record.name) return null;
  if (tab.name === record.name) return null;
  // A name the person gave the tab by hand stays until they /rename the session again.
  if (firstSeen && tab.named) return null;
  return record.name;
}
