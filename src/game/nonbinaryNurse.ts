/** Zero-based cells in the supplied down/right/left/up/actions sheet. */
export function nonbinaryNurseFrames(action: string, direction: string) {
  if (action === "check") return { row: 4, frames: [0] };
  if (action === "interact") return { row: 4, frames: [1] };
  if (action === "sit") return { row: 3, frames: [0] };
  const walking = action === "walk" || action === "run";
  if (direction === "east" || direction === "west") {
    return { row: direction === "east" ? 1 : 2, frames: walking ? [0, 1, 2, 1] : [1] };
  }
  if (direction === "north") return { row: 3, frames: walking ? [0, 1] : [0] };
  return walking ? { row: 0, frames: [0, 1] } : { row: 4, frames: [4] };
}