/**
 * Color definitions for the Water Sort Puzzle.
 *
 * Pure TypeScript. No Cocos imports. Colors are referenced by name throughout
 * the game (tube state, undo history, level data), so a string union gives us
 * exhaustive switch checks and JSON-serializable values.
 */

export type Color =
  | 'RED'
  | 'BLUE'
  | 'GREEN'
  | 'YELLOW'
  | 'ORANGE'
  | 'PURPLE'
  | 'PINK'
  | 'CYAN'
  | 'TEAL'
  | 'LIME';

/**
 * Hex string mapping for Cocos `Color` usage (e.g. `new cc.Color().fromHEX(COLOR_HEX[c])`).
 * Values are saturated and mutually distinct so adjacent tubes stay readable.
 */
export const COLOR_HEX: Record<Color, string> = {
  RED: '#FF3B30',
  BLUE: '#007AFF',
  GREEN: '#34C759',
  YELLOW: '#FFCC00',
  ORANGE: '#FF9500',
  PURPLE: '#AF52DE',
  PINK: '#FF2D55',
  CYAN: '#5AC8FA',
  TEAL: '#30B0C7',
  LIME: '#B4D455',
};

/** All colors in canonical declaration order. */
export const ALL_COLORS: readonly Color[] = [
  'RED',
  'BLUE',
  'GREEN',
  'YELLOW',
  'ORANGE',
  'PURPLE',
  'PINK',
  'CYAN',
  'TEAL',
  'LIME',
];