import { describe, expect, it } from 'vitest';
import { ABILITY_TOKENS, nextTokenDrop, tokenDropHeight } from './abilityTokens';
import { collectAbilityToken } from './nurseCollectibles';

const [first, second, third] = ABILITY_TOKENS.dropAtMs;

describe('ability tokens', () => {
  it('never drop before shift 10', () => {
    expect(nextTokenDrop(9, [], [], 99_000)).toBeNull();
  });
  it('drop only the abilities the nurse is missing', () => {
    expect(nextTokenDrop(10, ['avocado'], [], first)).toBe('goose');
    expect(nextTokenDrop(10, ['avocado', 'goose', 'pillow'], [], 99_000)).toBeNull();
  });
  it('drop one by one, each waiting for its own slot', () => {
    expect(nextTokenDrop(10, [], [], first - 1)).toBeNull();
    expect(nextTokenDrop(10, [], [], first)).toBe('avocado');
    expect(nextTokenDrop(10, [], ['avocado'], second - 1)).toBeNull();
    expect(nextTokenDrop(10, [], ['avocado'], second)).toBe('goose');
    expect(nextTokenDrop(10, [], ['avocado', 'goose'], third)).toBe('pillow');
    expect(nextTokenDrop(10, [], ['avocado', 'goose', 'pillow'], 99_000)).toBeNull();
  });
  it('fall from the top, bounce, then rest on the floor', () => {
    expect(tokenDropHeight(0)).toBe(1);
    expect(tokenDropHeight(ABILITY_TOKENS.fallMs)).toBe(0);
    const firstBounce = tokenDropHeight(ABILITY_TOKENS.fallMs + ABILITY_TOKENS.bounces[0].ms / 2);
    const secondBounce = tokenDropHeight(ABILITY_TOKENS.fallMs + ABILITY_TOKENS.bounces[0].ms + ABILITY_TOKENS.bounces[1].ms / 2);
    expect(firstBounce).toBeCloseTo(ABILITY_TOKENS.bounces[0].height);
    expect(secondBounce).toBeGreaterThan(0);
    expect(secondBounce).toBeLessThan(firstBounce);
    expect(tokenDropHeight(10_000)).toBe(0);
  });
  it('collecting a token grants that ability once', () => {
    expect(collectAbilityToken(['goose'], 'pillow')).toEqual(['goose', 'pillow']);
    expect(collectAbilityToken(['goose'], 'goose')).toEqual(['goose']);
  });
});
