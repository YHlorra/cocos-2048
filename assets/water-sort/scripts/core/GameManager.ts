/**
 * Stateful orchestrator for one Water Sort level.
 *
 * Pure TypeScript — no `cc` imports. The view layer reads state via the
 * `get*` accessors and drives mutations via the public methods. Internal
 * tube state is cloned on construction / load / restart so external
 * references cannot leak in.
 */

import { ALL_COLORS, type Color } from './ColorType';
import { getTopSegment, isComplete, isEmpty, TUBE_CAPACITY, type TubeState } from './TubeData';
import type { MoveRecord } from './MoveRecord';
import { canPour, getPourFailureReason, pour, type PourFailureReason } from './TubeManager';
import { getCampaignLevel } from './data/CampaignLevels';
import { warn } from '../log';

export interface PourAttemptResult {
  record: MoveRecord | null;
  reason: PourFailureReason | null;
}

export interface GameSnapshot {
  version: 1;
  level: number;
  initialTubes: TubeState[];
  currentTubes: TubeState[];
  moveCount: number;
  history?: MoveRecord[];
}

export interface SnapshotRestoreResult {
  degraded: boolean;
  reason: string | null;
}

export class GameManager {
  private tubes: TubeState[] = [];
  private initialState: TubeState[] = [];
  private history: MoveRecord[] = [];
  private selectedIndex: number | null = null;
  private moveCount = 0;

  constructor(tubes: TubeState[] = []) {
    if (tubes.length > 0) {
      this.replaceState(tubes);
    }
  }

  // ---- selection ----

  select(index: number): void {
    this.selectedIndex = index;
  }

  clearSelection(): void {
    this.selectedIndex = null;
  }

  // ---- pour / undo ----

  /**
   * Try to pour the currently selected tube's top segment into `index`.
   * Returns the recorded move on success, or `{ record: null, reason }`
   * if no tube is selected, the target is the source, or the pour is
   * illegal. On failure the selection is preserved so the player can
   * try a different target; on success it is cleared.
   */
  attemptPourTo(index: number): PourAttemptResult {
    if (this.selectedIndex === null) {
      return { record: null, reason: 'source_empty' };
    }
    if (this.selectedIndex === index) {
      this.clearSelection();
      return { record: null, reason: 'same_tube' };
    }

    const reason = getPourFailureReason(this.tubes, this.selectedIndex, index);
    if (reason !== null) {
      return { record: null, reason };
    }

    const record = pour(this.tubes, this.selectedIndex, index);
    if (record === null) return { record: null, reason: 'source_empty' };

    this.clearSelection();
    this.history.push(record);
    this.moveCount++;
    return { record, reason: null };
  }

  /**
   * Reverse the most recent move. Returns true if a move was undone,
   * false if the history was empty (no-op).
   */
  undo(): MoveRecord | null {
    const last = this.history[this.history.length - 1];
    if (last === undefined) return null;

    const invalidReason = this.validateUndoRecord(last);
    if (invalidReason !== null) {
      warn('undo rejected due to inconsistent move history', {
        record: last,
        reason: invalidReason,
      });
      return null;
    }

    this.history.pop();

    const dst = this.tubes[last.to];
    const src = this.tubes[last.from];
    for (let i = 0; i < last.count; i++) dst.pop();
    for (let i = 0; i < last.count; i++) src.push(last.color);
    this.moveCount = Math.max(0, this.moveCount - 1);
    return last;
  }

  // ---- level lifecycle ----

  loadLevel(level: number): void {
    this.replaceState(getCampaignLevel(level) ?? []);
  }

  restart(): void {
    this.tubes = cloneTubes(this.initialState);
    this.history = [];
    this.selectedIndex = null;
    this.moveCount = 0;
  }

  // ---- win / deadlock ----

  /**
   * Won iff every tube is either empty or a complete single-color stack.
   * Per spec, a partial single-color tube (e.g. `[RED, RED]`) is NOT a win.
   */
  isWon(): boolean {
    for (const tube of this.tubes) {
      if (!isEmpty(tube) && !isComplete(tube)) return false;
    }
    return true;
  }

  /**
   * Deadlock iff the puzzle is not won AND no legal pour exists between
   * any pair of distinct tubes.
   */
  isDeadlocked(): boolean {
    if (this.isWon()) return false;
    for (let i = 0; i < this.tubes.length; i++) {
      for (let j = 0; j < this.tubes.length; j++) {
        if (i === j) continue;
        if (canPour(this.tubes, i, j)) return false;
      }
    }
    return true;
  }

  // ---- view-layer accessors ----

  getTubes(): readonly TubeState[] {
    return this.tubes;
  }

  getHistoryLength(): number {
    return this.history.length;
  }

  getMoveCount(): number {
    return this.moveCount;
  }

  createSnapshot(level: number): GameSnapshot {
    return {
      version: 1,
      level,
      initialTubes: cloneTubes(this.initialState),
      currentTubes: cloneTubes(this.tubes),
      moveCount: this.moveCount,
      history: this.moveCount === this.history.length ? cloneHistory(this.history) : undefined,
    };
  }

  restoreSnapshot(snapshot: GameSnapshot): SnapshotRestoreResult {
    if (snapshot.version !== 1) {
      throw new Error(`Unsupported snapshot version: ${snapshot.version}`);
    }

    const initialTubes = sanitizeTubes(snapshot.initialTubes, 'initialTubes');
    const currentTubes = sanitizeTubes(snapshot.currentTubes, 'currentTubes');
    if (initialTubes.length !== currentTubes.length) {
      throw new Error('Snapshot tube count mismatch');
    }
    if (!hasSameColorInventory(initialTubes, currentTubes)) {
      throw new Error('Snapshot color inventory mismatch');
    }

    const moveCount = sanitizeMoveCount(snapshot.moveCount);
    let history: MoveRecord[] = [];
    let degradedReason: string | null = null;

    if (snapshot.history === undefined) {
      degradedReason = 'snapshot history missing; restored board without undo history';
    } else {
      const candidateHistory = sanitizeHistory(snapshot.history, initialTubes.length);
      const replayedState = replayHistory(initialTubes, candidateHistory);

      if (replayedState === null) {
        degradedReason = 'snapshot history contains illegal pours';
      } else if (!areTubesEqual(replayedState, currentTubes)) {
        degradedReason = 'snapshot history does not match the saved board';
      } else if (candidateHistory.length !== moveCount) {
        degradedReason = 'snapshot move count does not match history length';
      } else {
        history = cloneHistory(candidateHistory);
      }
    }

    this.tubes = cloneTubes(currentTubes);
    this.initialState = cloneTubes(initialTubes);
    this.history = history;
    this.moveCount = degradedReason === null ? history.length : moveCount;
    this.selectedIndex = null;

    return {
      degraded: degradedReason !== null,
      reason: degradedReason,
    };
  }

  private validateUndoRecord(record: MoveRecord): string | null {
    if (!Number.isInteger(record.from) || !Number.isInteger(record.to)) {
      return 'move indices must be integers';
    }
    if (record.from < 0 || record.from >= this.tubes.length) {
      return 'source index out of range';
    }
    if (record.to < 0 || record.to >= this.tubes.length) {
      return 'target index out of range';
    }
    if (record.from === record.to) {
      return 'source and target must differ';
    }
    if (!Number.isInteger(record.count) || record.count <= 0) {
      return 'move count must be a positive integer';
    }

    const src = this.tubes[record.from];
    const dst = this.tubes[record.to];
    if (!src || !dst) {
      return 'source or target tube missing';
    }
    if (src.length + record.count > TUBE_CAPACITY) {
      return 'source tube would exceed capacity after undo';
    }
    if (dst.length < record.count) {
      return 'target tube does not contain enough layers to undo';
    }

    const top = getTopSegment(dst)!;
    if (top.color !== record.color) {
      return 'target top color does not match move record';
    }
    if (top.count < record.count) {
      return 'target top segment is shorter than move record';
    }

    return null;
  }

  private replaceState(tubes: TubeState[]): void {
    this.tubes = cloneTubes(tubes);
    this.initialState = cloneTubes(tubes);
    this.history = [];
    this.selectedIndex = null;
    this.moveCount = 0;
  }
}

function cloneTubes(tubes: TubeState[]): TubeState[] {
  return tubes.map(t => t.slice());
}

function cloneHistory(history: MoveRecord[]): MoveRecord[] {
  return history.map(record => ({ ...record }));
}

function sanitizeTubes(value: unknown, field: string): TubeState[] {
  if (!Array.isArray(value)) throw new Error(`snapshot: ${field} not an array`);
  return value.map((tube, ti) => {
    if (!Array.isArray(tube) || tube.length > TUBE_CAPACITY) {
      throw new Error(`snapshot: ${field}[${ti}] invalid tube`);
    }
    return tube.map((cell, ci) => {
      if (!isColor(cell)) throw new Error(`snapshot: ${field}[${ti}][${ci}] invalid color`);
      return cell;
    });
  });
}

function sanitizeMoveCount(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0) throw new Error('snapshot: invalid move count');
  return value as number;
}

function sanitizeHistory(value: unknown, tubeCount: number): MoveRecord[] {
  if (!Array.isArray(value)) throw new Error('snapshot: history not an array');
  return value.map((record, index) => sanitizeMoveRecord(record, index, tubeCount));
}

function sanitizeMoveRecord(value: unknown, index: number, tubeCount: number): MoveRecord {
  if (!value || typeof value !== 'object') {
    throw new Error(`snapshot: history[${index}] not an object`);
  }
  const c = value as Partial<MoveRecord>;
  const indexOk = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < tubeCount;
  if (!indexOk(c.from) || !indexOk(c.to) || c.from === c.to) {
    throw new Error(`snapshot: history[${index}] invalid tube indices`);
  }
  if (!Number.isInteger(c.count) || (c.count as number) <= 0 || (c.count as number) > TUBE_CAPACITY) {
    throw new Error(`snapshot: history[${index}] invalid count`);
  }
  if (!isColor(c.color)) throw new Error(`snapshot: history[${index}] invalid color`);
  return { from: c.from!, to: c.to!, color: c.color!, count: c.count! };
}

function replayHistory(initialTubes: TubeState[], history: MoveRecord[]): TubeState[] | null {
  const tubes = cloneTubes(initialTubes);

  for (const record of history) {
    const srcTop = getTopSegment(tubes[record.from]);
    if (srcTop === null || srcTop.color !== record.color || srcTop.count !== record.count) {
      return null;
    }

    const replayed = pour(tubes, record.from, record.to);
    if (replayed === null) {
      return null;
    }
  }

  return tubes;
}

export function areTubesEqual(left: TubeState[], right: TubeState[]): boolean {
  if (left.length !== right.length) return false;

  for (let i = 0; i < left.length; i++) {
    if (left[i].length !== right[i].length) return false;
    for (let j = 0; j < left[i].length; j++) {
      if (left[i][j] !== right[i][j]) return false;
    }
  }

  return true;
}

function hasSameColorInventory(left: TubeState[], right: TubeState[]): boolean {
  const leftCounts = countColors(left);
  const rightCounts = countColors(right);

  for (const color of ALL_COLORS) {
    if ((leftCounts.get(color) ?? 0) !== (rightCounts.get(color) ?? 0)) {
      return false;
    }
  }

  return true;
}

function countColors(tubes: TubeState[]): Map<Color, number> {
  const counts = new Map<Color, number>();

  for (const tube of tubes) {
    for (const color of tube) {
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
  }

  return counts;
}

function isColor(value: unknown): value is Color {
  return typeof value === 'string' && (ALL_COLORS as Color[]).indexOf(value as Color) !== -1;
}
