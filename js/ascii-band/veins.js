import { closerNeighbours } from "./geometry.js";

const JOIN_CHANCE = 0.15;

function randomVeinEnd({ distance, cells }) {
  const furthest = distance[cells[cells.length - 1]] || 1;
  for (let tries = 0; tries < 20; tries++) {
    const cell = cells[Math.floor(Math.random() * cells.length)];
    if (Math.random() < distance[cell] / furthest) return cell;
  }
  return cells[cells.length - 1];
}

// Stops when it meets an existing vein, so they join like tree branches
function growVein(end, veins, distance, grid) {
  let cell = end;
  while (distance[cell] > 0 && !veins.has(cell)) {
    veins.add(cell);
    const options = closerNeighbours(cell, distance, grid);
    if (!options.length) return;
    const joined = options.find((option) => veins.has(option));
    cell = joined !== undefined && Math.random() < JOIN_CHANCE ? joined : options[Math.floor(Math.random() * options.length)];
  }
  veins.add(cell);
}

export function traceVeins(hand, grid, count) {
  const veins = new Set();
  for (let n = 0; n < count; n++) growVein(randomVeinEnd(hand), veins, hand.distance, grid);
  return [...veins].sort((a, b) => hand.distance[a] - hand.distance[b]);
}
