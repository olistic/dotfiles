/** The text of settings.json with this appearance, or null when it already has it. */
export function withAppearance(text, appearance) {
  const settings = JSON.parse(text);
  if (settings.appearance === appearance) return null;
  const next = `${JSON.stringify({ ...settings, appearance }, null, 2)}\n`;
  // Git calls a file modified when its size changes, so "dark" takes a space to match "light".
  return next.replace('"appearance": "dark"', '"appearance": "dark" ');
}
