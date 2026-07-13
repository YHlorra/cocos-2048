/**
 * Undo-stack entry describing a single pour.
 *
 * `color` + `count` together are the entire top segment that moved, which is
 * everything undo needs to replay the move in reverse.
 */

import { Color } from './ColorType';

export interface MoveRecord {
  from: number;
  to: number;
  color: Color;
  count: number;
}