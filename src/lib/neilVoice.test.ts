import { afterEach, describe, expect, it, vi } from "vitest";

function setup() {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const oscillators: Array<ReturnType<typeof oscillator>> = [];
  function oscillator() {
    return { type: "", frequency: param(), connect: vi.fn((node: unknown) => node), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null as (() => void) | null };
  }
  const context = {
    currentTime: 1, state: "running", destination: {},
    createOscillator: () => { const osc = oscillator(); oscillators.push(osc); return osc; },
    createGain: () => ({ gain: param(), connect: vi.fn((node: unknown) => node), disconnect: vi.fn() }),
    createBiquadFilter: () => ({ type: "", frequency: param(), Q: param(), connect: vi.fn(), disconnect: vi.fn() }),
  };
  vi.stubGlobal("window", { AudioContext: class { constructor() { return context; } } });
  return oscillators;
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
describe("Neil's pompous dialogue voice", () => {
  it("plays four grumbles followed by a falling humph, with a sharper emphatic finish", async () => {
    const oscillators = setup();
    const { playNeilDialogue } = await import("./sfx");
    playNeilDialogue();
    expect(oscillators).toHaveLength(5);
    expect(oscillators[0]?.start).toHaveBeenCalledWith(1);
    expect(oscillators[4]?.frequency.setValueAtTime).toHaveBeenCalledWith(172, 1.48);
    expect(oscillators[4]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(82, 1.71);
    playNeilDialogue(true);
    expect(oscillators[9]?.frequency.setValueAtTime).toHaveBeenCalledWith(210, 1.48);
    expect(oscillators[0]?.disconnect).toHaveBeenCalledOnce();
  });
  it("cancels on advancing, closing and muting without leaving scheduled sounds", async () => {
    const oscillators = setup();
    const sfx = await import("./sfx");
    const cancel = sfx.playNeilDialogue();
    cancel(); cancel();
    expect(oscillators.every(osc => osc.disconnect.mock.calls.length === 1)).toBe(true);
    sfx.playNeilDialogue();
    sfx.setSoundEnabled(false);
    expect(oscillators.every(osc => osc.disconnect.mock.calls.length === 1)).toBe(true);
    sfx.playNeilDialogue();
    expect(oscillators).toHaveLength(10);
  });
});