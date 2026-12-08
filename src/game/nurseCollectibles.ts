import type { AbilityAvailability, SpecialId } from './nurseAbilities';

export const NURSE_COLLECTIBLES = [
  { id: 'avocado', catastropheId: 'avocado-avalanche', name: 'Avocado Avalanche', description: 'Throw an avocado at Neil for 5 HP damage and stun him for two seconds.' },
  { id: 'goose', catastropheId: 'goosepocalypse', name: 'Goosepocalypse', description: 'Send a goose through the doors to attack Neil for 10 HP damage. Nurse throws pause during its attack.' },
  { id: 'pillow', catastropheId: 'pillow-shortage', name: 'Pillow Whirlwind', description: 'Surround the nurse with pillows, protecting her from damage for seven seconds.' },
] as const;

export function normalizeCollectibles(value: unknown): SpecialId[] {
  return NURSE_COLLECTIBLES.filter(item => Array.isArray(value) && value.includes(item.id)).map(item => item.id);
}

/** Called only at the completed catastrophe's conclusion, never at launch. */
export function unlockCatastropheCollectible(owned: readonly SpecialId[], catastropheId: string, source: 'auto' | 'dev'): SpecialId[] {
  const item = NURSE_COLLECTIBLES.find(item => item.catastropheId === catastropheId);
  return normalizeCollectibles(source === 'auto' && item ? [...owned, item.id] : owned);
}

export function collectibleAvailability(owned: readonly SpecialId[]): AbilityAvailability {
  return { avocado: owned.includes('avocado'), goose: owned.includes('goose'), pillow: owned.includes('pillow') };
}
/** A floor token the nurse walked to and picked up mid-shift. */
export function collectAbilityToken(owned: readonly SpecialId[], id: SpecialId): SpecialId[] {
  return normalizeCollectibles([...owned, id]);
}
