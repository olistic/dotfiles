/** The text of settings.json with this appearance, or null when the text is already right. */
export function withAppearance(text, appearance) {
  const serialized = `${JSON.stringify({ ...JSON.parse(text), appearance }, null, 2)}\n`;
  // Git calls a file modified when its size changes, so "dark" takes a space to match "light".
  const next = serialized.replace('"appearance": "dark"', '"appearance": "dark" ');
  return next === text ? null : next;
}
