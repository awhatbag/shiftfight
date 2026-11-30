import { describe, expect, it } from 'vitest';
import { collectibleAvailability, normalizeCollectibles, unlockCatastropheCollectible } from './nurseCollectibles';

describe('catastrophe collectible ownership', () => {
  it('Avocado Avalanche unlocks only avocado', () => {
    expect(collectibleAvailability(unlockCatastropheCollectible([], 'avocado-avalanche', 'auto'))).toEqual({ avocado: true, goose: false, pillow: false });
  });
  it('Goosepocalypse unlocks only goose', () => {
    expect(unlockCatastropheCollectible([], 'goosepocalypse', 'auto')).toEqual(['goose']);
  });
  it('Great Pillow Shortage unlocks only pillow', () => {
    expect(unlockCatastropheCollectible([], 'pillow-shortage', 'auto')).toEqual(['pillow']);
  });
  it('Dev completions never award ownership', () => {
    for (const id of ['avocado-avalanche', 'goosepocalypse', 'pillow-shortage']) {
      expect(unlockCatastropheCollectible([], id, 'dev')).toEqual([]);
    }
  });
  it('ownership survives saving and loading without duplicate or unknown items', () => {
    const owned = unlockCatastropheCollectible(['goose'], 'avocado-avalanche', 'auto');
    expect(normalizeCollectibles(JSON.parse(JSON.stringify(owned)))).toEqual(['avocado', 'goose']);
    expect(unlockCatastropheCollectible(owned, 'avocado-avalanche', 'auto')).toEqual(owned);
    expect(normalizeCollectibles(['pillow', 'pillow', 'unknown'])).toEqual(['pillow']);
  });
  it('old saves and unrecognised catastrophes grant nothing', () => {
    expect(collectibleAvailability(normalizeCollectibles(undefined))).toEqual({ avocado: false, goose: false, pillow: false });
    expect(unlockCatastropheCollectible([], 'unknown', 'auto')).toEqual([]);
  });
});