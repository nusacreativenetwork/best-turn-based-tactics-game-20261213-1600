// elemental-combos.js — the hook: oil ignites, water conducts, shoves weaponise terrain.
import { tileKey, terrainAt, unitAt, neighbors4, manhattan } from './grid-and-terrain.js';

export function overlayAt(battle, x, y) { return battle.overlays[tileKey(x, y)] || null; }
export function isWet(battle, unit) {
  return unit.wet > 0 || terrainAt(battle, unit.x, unit.y).key === 'water';
}
export function coatOil(battle, tiles, events) {
  for (const t of tiles) {
    if (!terrainAt(battle, t.x, t.y).passable || terrainAt(battle, t.x, t.y).key === 'water') continue;
    const o = battle.overlays[tileKey(t.x, t.y)] || (battle.overlays[tileKey(t.x, t.y)] = {});
    if (!o.fire) o.oil = true;
  }
  events.push({ type: 'oil', tiles });
}
// Ignite a tile: oil burns for 2 rounds and spreads to connected oil.
export function igniteTile(battle, x, y, events, depth = 0) {
  if (depth > 24) return;
  const key = tileKey(x, y);
  const o = battle.overlays[key] || (battle.overlays[key] = {});
  const wasOil = !!o.oil;
  if (o.fire > 0 && !wasOil) return;
  o.oil = false; o.fire = Math.max(o.fire || 0, 2);
  events.push({ type: 'ignite', x, y, wasOil });
  const victim = unitAt(battle, x, y);
  if (victim && wasOil) events.push({ type: 'combo', text: 'OIL IGNITED!', x, y });
  if (wasOil) for (const [nx, ny] of neighbors4(x, y)) {
    if (overlayAt(battle, nx, ny)?.oil) igniteTile(battle, nx, ny, events, depth + 1);
  }
}
export function igniteArea(battle, tiles, events) {
  let anyOil = false;
  for (const t of tiles) { if (overlayAt(battle, t.x, t.y)?.oil) anyOil = true; igniteTile(battle, t.x, t.y, events); }
  return anyOil;
}
// Chain lightning targets: nearest foes within jump range; wet foes extend the jump.
export function chainLightningTargets(battle, caster, firstTarget, maxJumps = 2) {
  const targets = [firstTarget];
  let from = firstTarget;
  for (let jump = 0; jump < maxJumps; jump++) {
    const reach = isWet(battle, from) ? 3 : 2;
    let best = null, bestD = 99;
    for (const u of battle.units) {
      if (u.hp <= 0 || u.side === caster.side || targets.includes(u)) continue;
      const d = manhattan(from.x, from.y, u.x, u.y);
      if (d <= reach && d < bestD) { best = u; bestD = d; }
    }
    if (!best) break;
    targets.push(best); from = best;
  }
  return targets;
}
// Push a unit away from (fromX,fromY). Returns landing + collision/hazard notes.
export function shoveUnit(battle, unit, fromX, fromY, distance, events) {
  let dx = Math.sign(unit.x - fromX), dy = Math.sign(unit.y - fromY);
  if (dx === 0 && dy === 0) dx = 1;
  if (Math.abs(unit.x - fromX) >= Math.abs(unit.y - fromY)) dy = 0; else dx = 0;
  let moved = 0, collision = false;
  for (let step = 0; step < distance; step++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (!terrainAt(battle, nx, ny).passable || unitAt(battle, nx, ny)) { collision = true; break; }
    unit.x = nx; unit.y = ny; moved++;
  }
  const terrain = terrainAt(battle, unit.x, unit.y).key;
  const overlay = overlayAt(battle, unit.x, unit.y);
  const hazard = overlay?.fire > 0 ? 'fire' : terrain === 'water' ? 'water' : terrain === 'vent' ? 'vent' : null;
  events.push({ type: 'shove', unitId: unit.id, moved, collision, hazard, x: unit.x, y: unit.y });
  return { moved, collision, hazard };
}
export function tickOverlaysAtRoundEnd(battle) {
  for (const [key, o] of Object.entries(battle.overlays)) {
    if (o.fire > 0) { o.fire--; if (o.fire <= 0) delete o.fire; }
    if (!o.fire && !o.oil) delete battle.overlays[key];
  }
}
