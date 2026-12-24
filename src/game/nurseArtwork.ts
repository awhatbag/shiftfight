/** Supplied horizontal rows; every sequence is zero-based and loops as written. */
export const PRIYA_WALK = [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3], [0, 2, 3, 2, 1, 3, 2, 0]];
export const DOT_WALK = [[0, 1, 2, 3], [0, 1, 2, 3], [4, 5, 6, 7], [4, 5, 6, 7]];
export function playerNurseFrames(presentation: string, action: string, direction: string) {
  if (action === 'check') return { row: 4, frames: [0] };
  if (action === 'interact') return { row: 4, frames: [1, 2] };
  const row = direction === 'north' ? 3 : direction === 'west' ? 1 : direction === 'east' ? 2 : 0;
  if (action !== 'walk' && action !== 'run') return { row: 4, frames: [presentation === 'male' ? 5 : 0] };
  const sequences = presentation === 'male' ? [[0, 1], [0, 1, 2, 1], [0, 1, 2, 1], [0, 1, 2, 3, 4]] : [[0, 1], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3, 4, 5, 6, 7]];
  return { row, frames: sequences[row] ?? [0] };
}
export function dotReactionFrame(completed: number, elapsed: number) {
  return { row: 2, col: ((Math.max(1, completed) - 1) % 2) * 3 + Math.min(2, Math.floor(Math.max(0, elapsed) / 338)) };
}
