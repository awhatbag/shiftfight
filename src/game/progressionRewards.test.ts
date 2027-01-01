import { describe, expect, it } from "vitest";
import { freshUnlockKeys, maxUpgradeTier, shopRankRequirement, shopRankUnlocked, unlocksBetween } from "./progressionRewards";
import { BED_UPGRADES } from "./bedUpgrades";
import { GEAR_ITEMS } from "./gear";
import { NURSE_RANKS, nurseRank, STAFF, UPGRADE_INFO } from "./config";

function firstXpAtRank(level: number): number {
  for (let xp = 0; xp <= 2_000_000; xp += 10) {
    if (nurseRank(xp).level >= level) return xp;
  }
  throw new Error(`rank ${level} unreachable`);
}

describe("freshUnlockKeys", () => {
  it("returns nothing when the rank does not change", () => {
    const xp = firstXpAtRank(2);
    expect(freshUnlockKeys(xp, xp + 5)).toEqual([]);
  });

  it("flags exactly the items whose rank requirement was crossed", () => {
    const before = firstXpAtRank(2) - 10; // still rank 1
    const after = firstXpAtRank(2); // just reached rank 2
    const keys = freshUnlockKeys(before, after);
    const expected = [
      ...GEAR_ITEMS.filter((g) => (g.rank ?? 1) === 2).map((g) => g.key),
      ...BED_UPGRADES.filter((b) => (b.rank ?? 1) === 2).map((b) => b.key),
      ...STAFF.filter((s) => (s.rank ?? 2) === 2).map((s) => s.key),
    ];
    expect(keys.sort()).toEqual(expected.sort());
    expect(keys).not.toContain("tier5");
  });

  it("includes tier5 only when crossing into rank 4", () => {
    const before = firstXpAtRank(4) - 10;
    const after = firstXpAtRank(4);
    expect(freshUnlockKeys(before, after)).toContain("tier5");
    const r2 = freshUnlockKeys(firstXpAtRank(3) - 10, firstXpAtRank(3));
    expect(r2).not.toContain("tier5");
  });
});

describe("twenty-rank career", () => {
  const ladder = [
    [0, "Bank Shift"], [380, "Staff Nurse"], [900, "Senior Nurse"],
    [1700, "Ward Sister"], [2800, "Matron"], [4100, "Deputy DON"],
    [5600, "Charge Nurse"], [7300, "Night Coordinator"], [9200, "Bed Manager"],
    [11400, "Clinical Lead"], [13900, "Triage Sovereign"], [16700, "Patient Flow Captain"],
    [19800, "Rapid Response Boss"], [23300, "Senior Matron"], [27200, "Clinical Director"],
    [31500, "Chief Nursing Officer"], [36300, "Hospital Executive"], [41600, "Wing Legend"],
    [47500, "Patron Saint of Shifts"], [54000, "Supreme Shift Champion"],
  ] as const;

  it("contains exactly the twenty approved titles and thresholds", () => {
    expect(NURSE_RANKS.map((rank) => [rank.xp, rank.title])).toEqual(ladder);
  });

  it.each(ladder.map(([xp, title], index) => ({ xp, title, level: index + 1 })))
    ("promotes to $title at $xp Career XP, not one XP earlier", ({ xp, title, level }) => {
      expect(nurseRank(xp)).toMatchObject({ level, title, progress: level === 20 ? 1 : 0 });
      if (xp > 0) expect(nurseRank(xp - 1).level).toBe(level - 1);
    });

  it("preserves Matron saves and continues their progress toward Deputy DON", () => {
    expect(nurseRank(2800)).toMatchObject({ level: 5, title: "Matron", next: { xp: 4100, title: "Deputy DON" } });
    expect(nurseRank(3450).progress).toBe(0.5);
  });

  it("caps the highest title and progress after 54000 XP", () => {
    expect(nurseRank(100000)).toMatchObject({ level: 20, title: "Supreme Shift Champion", next: null, progress: 1 });
  });

  it("prestige promotions never reannounce existing shop unlocks", () => {
    for (const [xp] of ladder.slice(5)) {
      expect(freshUnlockKeys(xp - 1, xp)).toEqual([]);
      expect(unlocksBetween(xp - 1, xp, 10, 10)).toEqual([]);
      expect(maxUpgradeTier(nurseRank(xp).level)).toBe(5);
    }
  });
});

describe("shared shop rank gates", () => {
  const items = [
    ...GEAR_ITEMS.map((item) => ({ ...item, need: item.rank ?? 1 })),
    ...BED_UPGRADES.map((item) => ({ ...item, need: item.rank ?? 1 })),
    ...STAFF.map((item) => ({ ...item, need: item.rank ?? 2 })),
  ];

  it.each(items)("aligns $key restrictions, NEW badge and announcement", (item) => {
    expect(shopRankRequirement(item.key)).toBe(item.need);
    expect(shopRankUnlocked(item.key, item.need - 1)).toBe(false);
    expect(shopRankUnlocked(item.key, item.need)).toBe(true);
    if (item.need > 1) {
      const xp = NURSE_RANKS[item.need - 1]!.xp;
      expect(freshUnlockKeys(xp - 1, xp)).toContain(item.key);
      expect(unlocksBetween(xp - 1, xp, 1, 1)).toContain(`${item.icon} ${item.name}`);
    }
  });

  it("unlocks tier five only at Rank 4 across all three paths", () => {
    expect(shopRankRequirement("tier5")).toBe(4);
    expect(maxUpgradeTier(3)).toBe(4);
    expect(maxUpgradeTier(4)).toBe(5);
    expect(freshUnlockKeys(1699, 1700)).toContain("tier5");
    expect(unlocksBetween(1699, 1700, 1, 1)).toContain(`⬆️ ${UPGRADE_INFO.map((item) => item.name).join(", ")} tier 5`);
  });

  it("includes every crossed unlock once even when a reward skips ranks", () => {
    const expected = items.filter((item) => item.need > 1).map((item) => item.key).concat("tier5");
    expect(freshUnlockKeys(0, 54000).sort()).toEqual(expected.sort());
    expect(unlocksBetween(0, 54000, 1, 1)).toHaveLength(expected.length);
  });

  it("never unlocks an unknown item or announces unlocks when XP drops", () => {
    expect(shopRankUnlocked("unknown", 20)).toBe(false);
    expect(freshUnlockKeys(54000, 0)).toEqual([]);
    expect(unlocksBetween(54000, 0, 1, 1)).toEqual([]);
  });
});
