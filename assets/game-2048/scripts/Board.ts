export interface TileData {
  row: number;
  col: number;
  value: number;
  id: number;
}

export class Board {
  private grid: (TileData | null)[][] = [];
  private size = 4;
  private nextId = 0;

  init() {
    this.grid = [];
    for (let r = 0; r < this.size; r++) {
      this.grid[r] = [];
      for (let c = 0; c < this.size; c++) {
        this.grid[r][c] = null;
      }
    }
    this.nextId = 0;
  }

  spawnTile(row: number, col: number, value?: number): TileData | null {
    if (this.grid[row][col]) return null;
    const tile: TileData = {
      row, col,
      value: value || (Math.random() < 0.9 ? 2 : 4),
      id: this.nextId++,
    };
    this.grid[row][col] = tile;
    return tile;
  }

  spawnRandomTile(): TileData | null {
    const empty: { r: number; c: number }[] = [];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (!this.grid[r][c]) empty.push({ r, c });
      }
    }
    if (empty.length === 0) return null;
    const cell = empty[Math.floor(Math.random() * empty.length)];
    return this.spawnTile(cell.r, cell.c);
  }

  move(direction: 'up' | 'down' | 'left' | 'right'): { moved: boolean; score: number; merged: { row: number; col: number; value: number }[] } {
    let score = 0;
    const merged: { row: number; col: number; value: number }[] = [];

    let moved = false;

    const isHorizontal = direction === 'left' || direction === 'right';
    const isReverse = direction === 'right' || direction === 'down';

    for (let i = 0; i < this.size; i++) {
      let tiles: (TileData | null)[] = [];
      for (let j = 0; j < this.size; j++) {
        const r = isHorizontal ? i : j;
        const c = isHorizontal ? j : i;
        tiles.push(this.grid[r][c]);
      }

      if (isReverse) tiles.reverse();

      const before = tiles.map(t => t?.value ?? null);
      const compressed = tiles.filter(t => t !== null) as TileData[];
      const result: (TileData | null)[] = [];
      let lineScore = 0;
      let resultIdx = 0;

      for (let k = 0; k < compressed.length; k++) {
        if (k + 1 < compressed.length && compressed[k].value === compressed[k + 1].value) {
          const newValue = compressed[k].value * 2;
          result.push({ ...compressed[k], value: newValue });
          lineScore += newValue;
          const finalJ = isReverse ? (this.size - 1 - resultIdx) : resultIdx;
          if (isHorizontal) {
            merged.push({ row: i, col: finalJ, value: newValue });
          } else {
            merged.push({ row: finalJ, col: i, value: newValue });
          }
          k++;
        } else {
          result.push({ ...compressed[k] });
        }
        resultIdx++;
      }

      while (result.length < this.size) {
        result.push(null);
      }

      if (isReverse) result.reverse();

      const after = result.map(t => t?.value ?? null);
      if (before.some((v, j) => v !== after[j])) moved = true;

      for (let j = 0; j < this.size; j++) {
        const r = isHorizontal ? i : j;
        const c = isHorizontal ? j : i;
        const existing = result[j];
        if (existing) {
          this.grid[r][c] = { ...existing, row: r, col: c };
        } else {
          this.grid[r][c] = null;
        }
      }
      score += lineScore;
    }

    return { moved, score, merged };
  }

  canMove(): boolean {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = this.grid[r][c];
        if (!cell) return true;

        if (c + 1 < this.size) {
          const right = this.grid[r][c + 1];
          if (right && right.value === cell.value) return true;
        }
        if (r + 1 < this.size) {
          const down = this.grid[r + 1][c];
          if (down && down.value === cell.value) return true;
        }
      }
    }
    return false;
  }

  getGrid() { return this.grid; }
  getSize() { return this.size; }
}
