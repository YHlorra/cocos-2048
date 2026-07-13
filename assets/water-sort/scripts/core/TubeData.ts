/**
 * Tube data model + pure helpers.
 *
 * A tube is an ordered array of color values from bottom to top, with a fixed
 * capacity of 4 layers. Tubes are filled bottom-up and never sparse — empty
 * tubes are `[]`, not arrays with null slots.
 *
 * Pure TypeScript. No Cocos imports. All helpers are side-effect free.
 */

import { Color } from './ColorType';

export const TUBE_CAPACITY = 4;

export type TubeState = Color[];

export interface TopSegment {
  color: Color;
  count: number;
}

/**
 * Walk down from the top and count consecutive same-color layers.
 * Empty tube -> null.
 */
export function getTopSegment(tube: TubeState): TopSegment | null {
  if (tube.length === 0) return null;
  const top = tube[tube.length - 1];
  let count = 0;
  for (let i = tube.length - 1; i >= 0; i--) {
    if (tube[i] === top) count++;
    else break;
  }
  return { color: top, count };
}

export function isEmpty(tube: TubeState): boolean {
  return tube.length === 0;
}

/**
 * Complete = exactly 4 layers, all the same color.
 * Partial single-color tubes (e.g. `[RED, RED]`) are NOT complete.
 */
export function isComplete(tube: TubeState): boolean {
  if (tube.length !== TUBE_CAPACITY) return false;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}