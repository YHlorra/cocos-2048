import type { TubeState } from '../TubeData';

export const CAMPAIGN_LEVEL_COUNT = 20;

const CAMPAIGN_LEVELS: readonly TubeState[][] = [
  [['RED', 'BLUE'], ['BLUE', 'RED', 'BLUE'], ['GREEN', 'GREEN', 'RED'], [], ['GREEN', 'GREEN', 'RED', 'BLUE']],
  [[], ['BLUE', 'BLUE', 'GREEN', 'RED'], ['GREEN', 'BLUE', 'RED'], ['GREEN', 'GREEN', 'BLUE', 'RED'], ['RED']],
  [['RED', 'RED', 'GREEN'], ['BLUE', 'BLUE', 'BLUE', 'GREEN'], [], ['GREEN'], ['BLUE', 'RED', 'RED', 'GREEN']],
  [['RED', 'GREEN'], ['BLUE', 'GREEN'], [], ['BLUE', 'RED', 'BLUE', 'GREEN'], ['BLUE', 'RED', 'RED', 'GREEN']],
  [[], ['BLUE', 'BLUE', 'GREEN', 'RED'], [], ['BLUE', 'GREEN', 'GREEN', 'BLUE'], ['RED', 'RED', 'GREEN', 'RED']],
  [[], ['BLUE', 'GREEN'], ['GREEN', 'RED', 'BLUE', 'RED'], ['RED', 'BLUE', 'GREEN'], ['RED', 'BLUE', 'GREEN']],
  [['RED', 'RED', 'GREEN'], ['BLUE'], ['GREEN', 'RED', 'RED', 'BLUE'], ['GREEN', 'BLUE', 'GREEN', 'BLUE'], []],
  [['RED', 'BLUE', 'GREEN'], ['BLUE', 'BLUE', 'GREEN'], [], ['RED', 'RED', 'GREEN'], ['RED', 'BLUE', 'GREEN']],
  [['RED', 'RED', 'RED', 'GREEN'], ['BLUE'], ['GREEN', 'GREEN', 'BLUE'], ['RED', 'GREEN', 'BLUE'], ['BLUE']],
  [[], ['BLUE', 'BLUE', 'BLUE', 'RED'], ['GREEN', 'RED'], ['RED', 'BLUE'], ['GREEN', 'GREEN', 'GREEN', 'RED']],
  [['YELLOW', 'BLUE', 'RED'], ['BLUE', 'BLUE', 'GREEN', 'RED'], ['GREEN', 'RED'], ['YELLOW', 'GREEN', 'RED'], ['YELLOW', 'YELLOW', 'GREEN', 'BLUE'], []],
  [['RED', 'RED', 'GREEN', 'YELLOW'], ['BLUE', 'YELLOW'], [], ['YELLOW', 'GREEN', 'BLUE'], ['RED', 'GREEN', 'GREEN', 'BLUE'], ['RED', 'YELLOW', 'BLUE']],
  [['RED', 'RED', 'BLUE', 'YELLOW'], ['BLUE', 'BLUE', 'YELLOW'], ['GREEN', 'GREEN', 'RED', 'YELLOW'], [], ['YELLOW'], ['GREEN', 'GREEN', 'RED', 'BLUE']],
  [['RED', 'RED', 'YELLOW', 'BLUE'], ['BLUE', 'BLUE', 'GREEN', 'RED'], ['GREEN', 'GREEN', 'BLUE'], ['YELLOW', 'RED', 'YELLOW'], ['GREEN', 'YELLOW'], []],
  [['RED', 'RED', 'YELLOW', 'BLUE'], [], ['GREEN', 'YELLOW', 'RED', 'BLUE'], ['YELLOW', 'YELLOW', 'RED', 'BLUE'], ['GREEN', 'GREEN', 'GREEN', 'BLUE'], []],
  [['RED', 'YELLOW', 'RED'], ['BLUE', 'YELLOW', 'RED'], ['GREEN', 'GREEN', 'YELLOW', 'BLUE'], [], ['ORANGE', 'BLUE', 'BLUE', 'YELLOW'], ['ORANGE', 'ORANGE', 'ORANGE', 'GREEN'], ['GREEN', 'RED']],
  [[], ['ORANGE', 'RED'], ['GREEN', 'BLUE', 'BLUE', 'RED'], ['YELLOW', 'YELLOW', 'YELLOW', 'BLUE'], ['ORANGE', 'RED', 'BLUE', 'ORANGE'], ['GREEN', 'GREEN', 'GREEN', 'YELLOW'], ['ORANGE', 'RED']],
  [['RED', 'RED', 'RED', 'ORANGE'], ['BLUE', 'BLUE', 'BLUE', 'YELLOW'], ['RED', 'ORANGE', 'GREEN', 'YELLOW'], [], ['ORANGE', 'ORANGE', 'YELLOW', 'BLUE'], ['GREEN', 'GREEN', 'YELLOW', 'GREEN'], []],
  [['RED', 'YELLOW', 'BLUE'], ['BLUE', 'RED', 'YELLOW'], ['GREEN', 'GREEN', 'BLUE'], [], ['ORANGE', 'ORANGE', 'RED'], ['ORANGE', 'GREEN', 'GREEN', 'RED'], ['ORANGE', 'YELLOW', 'BLUE', 'YELLOW']],
  [['RED', 'RED', 'YELLOW', 'BLUE'], ['BLUE', 'BLUE', 'GREEN'], [], ['GREEN', 'GREEN', 'YELLOW', 'GREEN'], ['ORANGE', 'BLUE'], ['RED', 'ORANGE', 'YELLOW'], ['ORANGE', 'ORANGE', 'RED', 'YELLOW']],
];

export function getCampaignLevel(level: number): TubeState[] | null {
  if (!Number.isInteger(level) || level < 1 || level > CAMPAIGN_LEVEL_COUNT) {
    return null;
  }

  return cloneTubes(CAMPAIGN_LEVELS[level - 1]);
}

function cloneTubes(tubes: readonly TubeState[]): TubeState[] {
  return tubes.map((tube) => tube.slice());
}
