/**
 * Pure pour-validation + pour-execution helpers operating on `TubeState[]`.
 *
 * Both functions are side-effect free except `pour`, which mutates the
 * passed array in place (consistent with `Board.move` in the 2048 game).
 * Callers that need the previous state for undo should snapshot first.
 */

import { TUBE_CAPACITY, getTopSegment, isEmpty, type TubeState } from './TubeData';
import type { MoveRecord } from './MoveRecord';

export type PourFailureReason =
  | 'out_of_range'
  | 'same_tube'
  | 'source_empty'
  | 'color_mismatch'
  | 'target_full';

/**
 * Validate a pour from `from` to `to`. Per spec:
 *   1. Source non-empty.
 *   2. Source and destination are different tubes.
 *   3. Destination top color matches source top color, OR destination empty.
 *   4. Destination has free space >= source top-segment count.
 */
export function getPourFailureReason(
  tubes: TubeState[],
  from: number,
  to: number,
): PourFailureReason | null {
  if (from < 0 || from >= tubes.length) return 'out_of_range';
  if (to < 0 || to >= tubes.length) return 'out_of_range';
  if (from === to) return 'same_tube';

  const src = tubes[from];
  if (isEmpty(src)) return 'source_empty';

  const top = getTopSegment(src)!;
  if (top.count === 0) return 'source_empty';

  const dst = tubes[to];
  const dstTop = getTopSegment(dst)!;
  if (dst.length > 0 && dstTop.color !== top.color) return 'color_mismatch';

  const freeSpace = TUBE_CAPACITY - dst.length;
  if (freeSpace < top.count) return 'target_full';

  return null;
}

/**
 * Validate a pour from `from` to `to`. Per spec:
 *   1. Source non-empty.
 *   2. Source and destination are different tubes.
 *   3. Destination top color matches source top color, OR destination empty.
 *   4. Destination has free space >= source top-segment count.
 */
export function canPour(tubes: TubeState[], from: number, to: number): boolean {
  return getPourFailureReason(tubes, from, to) === null;
}

/**
 * Move the entire consecutive top segment of the source tube to the
 * destination. Mutates `tubes` in place. Returns the `MoveRecord` on
 * success, or `null` if `canPour` fails (leaving `tubes` untouched).
 */
export function pour(tubes: TubeState[], from: number, to: number): MoveRecord | null {
  if (!canPour(tubes, from, to)) return null;

  const src = tubes[from];
  const dst = tubes[to];
  const top = getTopSegment(src)!;

  for (let i = 0; i < top.count; i++) src.pop();
  for (let i = 0; i < top.count; i++) dst.push(top.color);

  return { from, to, color: top.color, count: top.count };
}
