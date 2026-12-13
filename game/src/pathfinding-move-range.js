// pathfinding-move-range.js — Dijkstra move ranges, paths, line of sight, attack ranges.
import { BOARD_W, BOARD_H, inBounds, terrainAt, unitAt, manhattan, tileKey } from './grid-and-terrain.js';

// Dijkstra over terrain costs. Enemy-occupied tiles block; allies can be passed
// through but not stopped on. Returns Map key -> {x,y,cost,prev}.
export function computeMoveRange(battle, unit) {
  const budget = unit.moveLeft;
  const dist = new Map();
  const start = tileKey(unit.x, unit.y);
  dist.set(start, { x: unit.x, y: unit.y, cost: 0, prev: null });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > dist.get(tileKey(cur.x, cur.y)).cost) continue;
    for (const [nx, ny] of [[cur.x + 1, cur.y], [cur.x - 1, cur.y], [cur.x, cur.y + 1], [cur.x, cur.y - 1]]) {
      if (!inBounds(nx, ny)) continue;
      const terrain = terrainAt(battle, nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(battle, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terrain.moveCost;
      if (cost > budget) continue;
      const key = tileKey(nx, ny);
      if (!dist.has(key) || cost < dist.get(key).cost) {
        dist.set(key, { x: nx, y: ny, cost, prev: tileKey(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  // Cannot stop on any occupied tile (except own start).
  for (const [key, node] of [...dist]) {
    if (key === start) continue;
    if (unitAt(battle, node.x, node.y)) dist.delete(key);
  }
  return dist;
}
export function pathTo(moveRange, x, y) {
  const path = [];
  let node = moveRange.get(tileKey(x, y));
  if (!node) return null;
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.prev ? moveRange.get(node.prev) : null; }
  return path;
}
// Bresenham line; ruins between the endpoints block sight (endpoints never do).
export function hasLineOfSight(battle, ax, ay, bx, by) {
  let x = ax, y = ay;
  const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === bx && y === by) && guard++ < 64) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === bx && y === by) break;
    if (terrainAt(battle, x, y).blocksLos) return false;
  }
  return true;
}
export function abilityRangeTiles(battle, unit, ability, fromX = unit.x, fromY = unit.y) {
  const maxRange = ability.maxRange + (ability.bow && terrainAt(battle, fromX, fromY).height > 0 ? 1 : 0);
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    const d = manhattan(fromX, fromY, x, y);
    if (d < ability.minRange || d > maxRange) continue;
    if (ability.kind !== 'melee' && d > 1 && !hasLineOfSight(battle, fromX, fromY, x, y)) continue;
    tiles.push({ x, y });
  }
  return tiles;
}
export function canTargetTile(battle, unit, ability, x, y) {
  return abilityRangeTiles(battle, unit, ability).some(t => t.x === x && t.y === y);
}
export function distanceToNearestFoe(battle, unit, x = unit.x, y = unit.y) {
  let best = 99;
  for (const u of battle.units) if (u.hp > 0 && u.side !== unit.side) best = Math.min(best, manhattan(x, y, u.x, u.y));
  return best;
}
