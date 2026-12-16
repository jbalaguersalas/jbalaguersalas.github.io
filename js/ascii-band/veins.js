// The veins of the surge: thin paths from the hands and arms back to the fingertips.

import { closerNeighbours } from "./geometry.js";

const JOIN_CHANCE = 0.15; // chance, at each step, that a vein joins one that already exists

// A random cell to end a vein on. Far cells are more likely, so the veins reach the end of the arms.
function randomVeinEnd({ distance, cells }) {
  const furthest = distance[cells[cells.length - 1]] || 1;
  for (let tries = 0; tries < 20; tries++) {
    const cell = cells[Math.floor(Math.random() * cells.length)];
    if (Math.random() < distance[cell] / furthest) return cell;
  }
  return cells[cells.length - 1];
}

// One vein: from its end it walks back to a fingertip, one step closer each time, choosing at random.
// It stops when it meets a vein that is already there, so the veins join like the branches of a tree.
function growVein(end, veins, distance, grid) {
  let cell = end;
  while (distance[cell] > 0 && !veins.has(cell)) {
    veins.add(cell);
    const options = closerNeighbours(cell, distance, grid);
    if (!options.length) return; // a dead end (cannot happen on a hand found from the fingertips, but be safe)
    const joined = options.find((option) => veins.has(option));
    cell = joined !== undefined && Math.random() < JOIN_CHANCE ? joined : options[Math.floor(Math.random() * options.length)];
  }
  veins.add(cell);
}

// The cells of `count` veins, nearest to the fingertips first
export function traceVeins(hand, grid, count) {
  const veins = new Set();
  for (let n = 0; n < count; n++) growVein(randomVeinEnd(hand), veins, hand.distance, grid);
  return [...veins].sort((a, b) => hand.distance[a] - hand.distance[b]);
}
