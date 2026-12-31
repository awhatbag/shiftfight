import { describe, expect, it } from "vitest";
import { autosaveSlot, autosaveTitle, firstEmptySlot } from "./saveSlots";

describe("save-slot protection", () => {
  it("starts a new game in the first empty slot, preserving slot 1", () => {
    expect(firstEmptySlot([{ name: "Other nurse" }, null, null])).toBe(1);
    expect(firstEmptySlot([{}, {}, null])).toBe(2);
    expect(firstEmptySlot([null, {}, null])).toBe(0);
  });
  it("requires a choice when all three slots are full", () => {
    expect(firstEmptySlot([{}, {}, {}])).toBeNull();
    expect(autosaveSlot(null, [{}, {}, {}])).toBeNull();
  });
  it("continues saving to the deliberately chosen or loaded slot", () => {
    expect(autosaveSlot(2, [{}, null, {}])).toBe(2);
    expect(autosaveSlot(null, [{}, null, {}])).toBe(1);
    expect(autosaveSlot(9, [{}, null, {}])).toBe(1);
  });
  it("names every autosave after the nurse with an Autosave label", () => {
    expect(autosaveTitle("  Ivan  ")).toBe("Ivan — Autosave");
    expect(autosaveTitle("Dot")).toBe("Dot — Autosave");
    expect(autosaveTitle("")).toBe("Nurse — Autosave");
    expect(autosaveTitle(undefined)).toBe("Nurse — Autosave");
  });
});