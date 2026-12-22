import { describe, expect, it } from "vitest";
import { previousScreen, recordScreen } from "./screenHistory";

describe("screen history", () => {
  it("returns to the exact page the player came from", () => {
    const atSummary = recordScreen([], "shift", "summary");
    const atShop = recordScreen(atSummary, "summary", "shop");

    expect(previousScreen(atShop, "intro")).toEqual({ screen: "summary", history: [] });
  });

  it("tracks a multi-screen journey one Back step at a time", () => {
    const atShop = recordScreen(["summary"], "summary", "shop");
    const atCharacter = recordScreen(atShop, "shop", "character");
    const backAtShop = previousScreen(atCharacter, "intro");

    expect(backAtShop.screen).toBe("shop");
    expect(previousScreen(backAtShop.history, "intro").screen).toBe("summary");
  });

  it("never returns to a finished ward shift", () => {
    const history = recordScreen(["character", "shift"], "shift", "summary");

    expect(history).toEqual(["character"]);
    expect(previousScreen(["shift"], "intro")).toEqual({ screen: "intro", history: [] });
    expect(previousScreen([], "shift").screen).toBe("intro");
  });

  it("does not add duplicate entries when the screen does not change", () => {
    expect(recordScreen(["summary"], "shop", "shop")).toEqual(["summary"]);
  });
});
