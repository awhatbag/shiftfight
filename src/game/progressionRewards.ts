import { BED_UPGRADES } from "./bedUpgrades";
import { bedsForLevel, nurseRank, STAFF, UPGRADE_INFO } from "./config";
import { GEAR_ITEMS } from "./gear";

/** One rank lookup for announcements, badges, shop rows and purchase guards. */
const SHOP_RANK_UNLOCKS = [
  ...GEAR_ITEMS.map((item) => ({ key: item.key, rank: item.rank ?? 1, label: `${item.icon} ${item.name}` })),
  ...BED_UPGRADES.map((bed) => ({ key: bed.key, rank: bed.rank ?? 1, label: `${bed.icon} ${bed.name}` })),
  ...STAFF.map((member) => ({ key: member.key, rank: member.rank ?? 2, label: `${member.icon} ${member.name}` })),
  { key: "tier5", rank: 4, label: `⬆️ ${UPGRADE_INFO.map((upgrade) => upgrade.name).join(", ")} tier 5` },
];

export function shopRankRequirement(key: string): number {
  return SHOP_RANK_UNLOCKS.find((item) => item.key === key)?.rank ?? Infinity;
}

export function shopRankUnlocked(key: string, rank: number): boolean {
  return rank >= shopRankRequirement(key);
}

export function maxUpgradeTier(rank: number): number {
  return shopRankUnlocked("tier5", rank) ? 5 : 4;
}

function rankUnlocksBetween(beforeXp: number, afterXp: number) {
  const beforeRank = nurseRank(beforeXp).level;
  const afterRank = nurseRank(afterXp).level;
  return SHOP_RANK_UNLOCKS.filter((item) => item.rank > beforeRank && item.rank <= afterRank);
}

export type RewardPresentation = {
  beforeXp: number;
  afterXp: number;
  xpEarned: number;
  beforeRank: ReturnType<typeof nurseRank>;
  afterRank: ReturnType<typeof nurseRank>;
  unlocks: string[];
};

export function unlocksBetween(
  beforeXp: number,
  afterXp: number,
  beforeShiftLevel: number,
  afterShiftLevel: number,
): string[] {
  const unlocks = rankUnlocksBetween(beforeXp, afterXp).map((item) => item.label);
  const beforeBeds = bedsForLevel(beforeShiftLevel);
  const afterBeds = bedsForLevel(afterShiftLevel);
  if (afterBeds > beforeBeds) unlocks.push(`🛏️ ${afterBeds}-bed ward`);

  return [...new Set(unlocks)];
}

/** keys of shop items whose rank requirement was just crossed; "tier5" flags ward upgrades */
export function freshUnlockKeys(beforeXp: number, afterXp: number): string[] {
  return rankUnlocksBetween(beforeXp, afterXp).map((item) => item.key);
}

export function notableAchievement(stats: {
  maxCombo: number;
  mistakes: number;
  miniGames: number;
  miniFailed: number;
  callBells: number;
  helped: number;
}): string | null {
  if (stats.mistakes === 0 && stats.helped >= 3) return "✨ Clean chart — zero mistakes";
  if (stats.maxCombo >= 7) return `🔥 Ward on fire — x${stats.maxCombo} combo`;
  if (stats.miniGames > 0 && stats.miniFailed === 0) return "🎯 Bonus-round specialist";
  if (stats.callBells >= 6) return "🛎️ Bell whisperer";
  return stats.helped >= 5 ? `💚 ${stats.helped} patients steadied` : null;
}