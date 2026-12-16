// Shapes on the grid: the lightning zigzag and the paths over the hands.
// Cells are numbered row by row: cell = row * cols + col.

const HAND_LEVEL = 0.12; // cells brighter than this are part of a hand
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// Lightning shape by midpoint displacement: split each segment and push its midpoint sideways
export function zigzag(a, b, spread, levels) {
  let points = [a, b];
  for (let n = 0; n < levels; n++, spread *= 0.55) {
    const next = [points[0]];
    for (let k = 1; k < points.length; k++) {
      const from = points[k - 1], to = points[k];
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const push = (Math.random() - 0.5) * spread;
      // The midpoint, moved `push` pixels at a right angle to the segment
      next.push({ x: (from.x + to.x) / 2 - ((to.y - from.y) / length) * push, y: (from.y + to.y) / 2 + ((to.x - from.x) / length) * push }, to);
    }
    points = next;
  }
  return points;
}

// The cells next to cell `i` that are inside the grid
function neighbours(i, { cols, rows }) {
  const c = i % cols, r = (i - c) / cols, cells = [];
  for (const [stepCol, stepRow] of NEIGHBOURS) {
    const nextCol = c + stepCol, nextRow = r + stepRow;
    if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows) continue;
    cells.push(nextRow * cols + nextCol);
  }
  return cells;
}

// How far around a fingertip to look for the hand, in cells (cells are about twice as tall as wide)
const SEARCH_ROWS = 3, SEARCH_COLS = 6;

// The hand cell closest to a fingertip (the tip itself can fall on a dark cell), or -1
function nearestHandCell(tip, { luminance, cols, rows, cellW, cellH }) {
  const tipCol = Math.round(tip.x / cellW), tipRow = Math.round(tip.y / cellH);
  let best = -1, bestDistance = Infinity;
  for (let r = tipRow - SEARCH_ROWS; r <= tipRow + SEARCH_ROWS; r++) {
    for (let c = tipCol - SEARCH_COLS; c <= tipCol + SEARCH_COLS; c++) {
      if (c < 0 || r < 0 || c >= cols || r >= rows || luminance[r * cols + c] < HAND_LEVEL) continue;
      const distance = Math.hypot((c - tipCol) * cellW, (r - tipRow) * cellH);
      if (distance < bestDistance) { best = r * cols + c; bestDistance = distance; }
    }
  }
  return best;
}

// How far each hand cell is from the nearest fingertip, walking only over the hand (a breadth-first search).
// The electricity spreads in this order: down the finger, over the hand and up the arm to the edge of the band.
// Returns { distance, cells }: the steps of every cell (Infinity outside the hands) and the hand
// cells from the nearest fingertip to the furthest.
export function measureHand(grid, tipA, tipB) {
  const { luminance } = grid;
  const distance = new Float32Array(grid.cols * grid.rows).fill(Infinity);
  const cells = [nearestHandCell(tipA, grid), nearestHandCell(tipB, grid)].filter((i) => i >= 0);
  cells.forEach((i) => (distance[i] = 0));
  for (let head = 0; head < cells.length; head++) {
    const i = cells[head];
    for (const next of neighbours(i, grid)) {
      if (distance[next] !== Infinity || luminance[next] < HAND_LEVEL) continue;
      distance[next] = distance[i] + 1;
      cells.push(next);
    }
  }
  return { distance, cells };
}

// The cells of i that are one step closer to the fingertips (where a vein can come from)
export function closerNeighbours(i, distance, grid) {
  return neighbours(i, grid).filter((next) => distance[next] === distance[i] - 1);
}
