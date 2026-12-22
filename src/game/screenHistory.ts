export const GAME_PHASES = [
  "intro",
  "character",
  "shift",
  "summary",
  "shop",
  "dev",
  "fired",
  "ladder",
  "boss",
] as const;

export type GamePhase = (typeof GAME_PHASES)[number];

/** Record ordinary forward navigation without ever making a ward run returnable. */
export function recordScreen(
  history: readonly GamePhase[],
  current: GamePhase,
  next: GamePhase,
): GamePhase[] {
  const safeHistory = history.filter((phase) => phase !== "shift");
  if (current === next || current === "shift") return safeHistory;
  return [...safeHistory, current];
}

/** Pop the exact previous screen, skipping any stale ward entries from older flows. */
export function previousScreen(
  history: readonly GamePhase[],
  fallback: GamePhase,
): { screen: GamePhase; history: GamePhase[] } {
  const remaining = history.filter((phase) => phase !== "shift");
  const screen = remaining.pop() ?? (fallback === "shift" ? "intro" : fallback);
  return { screen, history: remaining };
}
