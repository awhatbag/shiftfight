import { useSyncExternalStore } from "react";

/** Shared top double-door controller: anyone entering/leaving holds the door open, it closes once nobody needs it. */
export type DoorPhase = "closed" | "opening" | "open" | "closing";
export const DOOR_FRAME_MS = 80;
export const DOOR_OPEN_MS = DOOR_FRAME_MS * 6;

const holders = new Set<symbol>();
const listeners = new Set<() => void>();
let phase: DoorPhase = "closed";
let timer: ReturnType<typeof setTimeout> | null = null;
/** the swing that is under way; a pause stops it and resuming restarts it */
let swing: (() => void) | null = null;
let paused = false;

function startSwing(done: () => void) {
  if (timer) clearTimeout(timer);
  timer = null;
  swing = done;
  if (paused) return;
  timer = setTimeout(() => { timer = null; swing = null; done(); }, DOOR_OPEN_MS);
}

function set(next: DoorPhase) { phase = next; listeners.forEach((l) => l()); }
function update() {
  // repeat holds/releases must not cancel an in-flight animation timer
  if (holders.size) {
    if (phase === "open" || phase === "opening") return;
    set("opening");
    startSwing(() => set("open"));
  } else {
    if (phase === "closed" || phase === "closing") return;
    set("closing");
    startSwing(() => { set("closed"); update(); });
  }
}

export function holdDoor(id: symbol) { holders.add(id); update(); }
export function releaseDoor(id: symbol) { if (holders.delete(id)) update(); }
export function doorPhase() { return phase; }
export function subscribeDoor(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
export function useDoorPhase() { return useSyncExternalStore(subscribeDoor, doorPhase, () => "closed" as DoorPhase); }

/** The player's pause freezes a door mid-swing; it swings again on resume. */
export function setDoorPaused(next: boolean) {
  if (paused === next) return;
  paused = next;
  if (paused) { if (timer) clearTimeout(timer); timer = null; }
  else if (swing) startSwing(swing);
  listeners.forEach((l) => l());
}
export function useDoorPaused() { return useSyncExternalStore(subscribeDoor, () => paused, () => false); }
