/** New games never inherit another game's active slot. */
export function firstEmptySlot(slots: readonly unknown[]): number | null {
  const index = slots.findIndex((slot) => slot == null);
  return index < 0 ? null : index;
}

/** Only a deliberately selected/loaded slot may overwrite an existing save. */
export function autosaveSlot(active: number | null, slots: readonly unknown[]): number | null {
  return active !== null && Number.isInteger(active) && active >= 0 && active < slots.length
    ? active
    : firstEmptySlot(slots);
}

export function autosaveTitle(nurseName: string | undefined): string {
  return `${nurseName?.trim() || "Nurse"} — Autosave`;
}