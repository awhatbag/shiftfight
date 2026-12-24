import { describe, expect, it } from 'vitest';
import { playerNurseFrames, PRIYA_WALK, DOT_WALK, dotReactionFrame } from './nurseArtwork';
describe('supplied nurse frame sequences', () => {
  it('loops male down through 1,2 and both side rows through 1,2,3,2', () => {
    expect(playerNurseFrames('male', 'walk', 'south')).toEqual({ row: 0, frames: [0, 1] });
    expect(playerNurseFrames('male', 'walk', 'west')).toEqual({ row: 1, frames: [0, 1, 2, 1] });
    expect(playerNurseFrames('male', 'walk', 'east')).toEqual({ row: 2, frames: [0, 1, 2, 1] });
  });
  it('uses all five male up poses in their supplied order', () => {
    expect(playerNurseFrames('male', 'walk', 'north')).toEqual({ row: 3, frames: [0, 1, 2, 3, 4] });
  });
  it('plays female rows in their supplied order', () => {
    expect(['south', 'west', 'east', 'north'].map(d => playerNurseFrames('female','walk',d).frames)).toEqual([[0,1],[0,1,2,3],[0,1,2,3],[0,1,2,3,4,5,6,7]]);
  });
  it('uses Priya’s explicit down and up sequences, with ordered side rows', () => {
    expect(PRIYA_WALK).toEqual([[0,1,2],[0,1,2,3],[0,1,2,3],[0,2,3,2,1,3,2,0]]);
  });
  it('keeps Dot’s down/up and left/right halves separate', () => {
    expect(DOT_WALK).toEqual([[0,1,2,3],[0,1,2,3],[4,5,6,7],[4,5,6,7]]);
  });
  it('alternates all three poses of Dot’s two success sets after completed jobs', () => {
    expect([1,2,3].map(n => [0,338,676].map(t => dotReactionFrame(n,t).col))).toEqual([[0,1,2],[3,4,5],[0,1,2]]);
  });
});
