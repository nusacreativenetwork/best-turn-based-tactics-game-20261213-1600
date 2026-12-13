// enemy-ai.js — one brain for foes and for the autotest auto-player:
// score every (move tile × ability × target) by expected damage, kills,
// combos, cover and height, then play the best activation through the engine.
import { terrainAt, unitAt, livingUnits, manhattan, tilesInRadius, tileKey } from './grid-and-terrain.js';
import { computeMoveRange, abilityRangeTiles, distanceToNearestFoe } from './pathfinding-move-range.js';
import { forecastAttack, expectedDamage } from './damage-forecast.js';
import { isWet, overlayAt, chainLightningTargets } from './elemental-combos.js';
import { moveUnit, useAbility, setOverwatch } from './battle-engine.js';

function scoreTileForUnit(battle, unit, x, y) {
  const terrain = terrainAt(battle, x, y);
  let score = terrain.cover * 0.06 + terrain.height * 2.2;
  if (terrain.key === 'water') score -= 1.5;
  if (terrain.key === 'vent') score -= 6;
  const overlay = overlayAt(battle, x, y);
  if (overlay?.fire > 0) score -= 9;
  if (overlay?.oil) score -= 3.5;
  // Exposure: foes who could reach this tile next activation.
  for (const foe of livingUnits(battle, unit.side === 'player' ? 'enemy' : 'player')) {
    const reach = foe.move + Math.max(...foe.abilities.map(a => a.maxRange));
    if (manhattan(x, y, foe.x, foe.y) <= reach) score -= 1.1;
  }
  return score;
}
// Evaluate attacking `target` with `ability` as if standing on (x,y).
function scoreAttackFrom(battle, unit, ability, target, x, y) {
  const savedX = unit.x, savedY = unit.y;
  unit.x = x; unit.y = y;
  const forecast = forecastAttack(battle, unit, target, ability);
  let score = expectedDamage(forecast) * 2.2;
  if (forecast.lethal) score += 26;
  else if (forecast.maybeLethal) score += 10;
  score += (1 - target.hp / target.maxHp) * 7; // focus the wounded
  if (target.boss) score += 4;
  if (forecast.counter) score -= (forecast.counter.dmg[0] + forecast.counter.dmg[1]) / 2 * 0.55;
  if (ability.lightning && isWet(battle, target)) score += 5;
  if ((ability.fire || ability.ignite) && overlayAt(battle, target.x, target.y)?.oil) score += 8;
  if (ability.shove) {
    const dx = Math.sign(target.x - x), dy = Math.sign(target.y - y);
    const lx = target.x + dx * ability.shove, ly = target.y + dy * ability.shove;
    if (overlayAt(battle, lx, ly)?.fire > 0 || terrainAt(battle, lx, ly).key === 'vent') score += 9;
    if (terrainAt(battle, lx, ly).key === 'water') score += 3;
  }
  unit.x = savedX; unit.y = savedY;
  return score;
}
function bestPlanFromTile(battle, unit, x, y) {
  let best = null;
  const foes = livingUnits(battle, unit.side === 'player' ? 'enemy' : 'player');
  const allies = livingUnits(battle, unit.side);
  for (const ability of unit.abilities) {
    if ((unit.cooldowns[ability.id] || 0) > 0) continue;
    if (ability.kind === 'melee' || ability.kind === 'ranged' || ability.kind === 'chain') {
      const savedX = unit.x, savedY = unit.y; unit.x = x; unit.y = y;
      const tiles = new Set(abilityRangeTiles(battle, unit, ability).map(t => tileKey(t.x, t.y)));
      unit.x = savedX; unit.y = savedY;
      for (const foe of foes) {
        if (!tiles.has(tileKey(foe.x, foe.y))) continue;
        let score = scoreAttackFrom(battle, unit, ability, foe, x, y);
        if (ability.kind === 'chain') {
          const savedX2 = unit.x, savedY2 = unit.y; unit.x = x; unit.y = y;
          score += (chainLightningTargets(battle, unit, foe, 2).length - 1) * 9;
          unit.x = savedX2; unit.y = savedY2;
        }
        if (!best || score > best.score) best = { score, ability, tx: foe.x, ty: foe.y };
      }
    } else if (ability.kind === 'aoe') {
      const savedX = unit.x, savedY = unit.y; unit.x = x; unit.y = y;
      const tiles = abilityRangeTiles(battle, unit, ability);
      unit.x = savedX; unit.y = savedY;
      for (const t of tiles) {
        let score = 0, hits = 0;
        for (const cell of tilesInRadius(t.x, t.y, ability.radius || 1)) {
          const victim = unitAt(battle, cell.x, cell.y);
          if (!victim) { if (ability.ignite && overlayAt(battle, cell.x, cell.y)?.oil) score += 4; continue; }
          if (victim.side !== unit.side) { score += scoreAttackFrom(battle, unit, ability, victim, x, y); hits++; }
          else if (victim.id !== unit.id) score -= 14;
        }
        if (hits && (!best || score > best.score)) best = { score, ability, tx: t.x, ty: t.y };
      }
    } else if (ability.kind === 'aoe-self') {
      let score = 0, hits = 0;
      for (const foe of foes) if (manhattan(x, y, foe.x, foe.y) <= 1) { score += scoreAttackFrom(battle, unit, ability, foe, x, y); hits++; }
      if (hits && (!best || score > best.score)) best = { score, ability, tx: x, ty: y };
    } else if (ability.kind === 'heal') {
      for (const ally of allies) {
        if (manhattan(x, y, ally.x, ally.y) > ability.maxRange) continue;
        const missing = ally.maxHp - ally.hp;
        if (missing >= 5) { const score = missing * 1.7; if (!best || score > best.score) best = { score, ability, tx: ally.x, ty: ally.y }; }
      }
    } else if (ability.kind === 'tile' && ability.oil) {
      // Oil under a cluster of foes sets up the Pyromancer.
      for (const foe of foes) {
        if (manhattan(x, y, foe.x, foe.y) > ability.maxRange || overlayAt(battle, foe.x, foe.y)?.oil) continue;
        const cluster = foes.filter(f => manhattan(f.x, f.y, foe.x, foe.y) <= 1).length;
        const score = 6 + cluster * 5;
        if (!best || score > best.score) best = { score, ability, tx: foe.x, ty: foe.y };
      }
    } else if (ability.kind === 'self') {
      let score = -1;
      if (ability.id === 'shieldwall' && foes.some(f => manhattan(x, y, f.x, f.y) <= 3)) score = 9;
      if (ability.id === 'phase' && distanceToNearestFoe(battle, unit, x, y) > 3) score = 12;
      if (ability.id === 'summon' && unit.enraged) score = 30;
      if (score > 0 && (!best || score > best.score)) best = { score, ability, tx: x, ty: y };
    }
  }
  return best;
}
// Play one full activation for `unit`. Returns the engine events.
export function playAiActivation(battle, unit, events) {
  if (battle.over || unit.hp <= 0) return events;
  const moveRange = computeMoveRange(battle, unit);
  let bestOverall = null;
  for (const node of moveRange.values()) {
    const plan = bestPlanFromTile(battle, unit, node.x, node.y);
    const tileScore = scoreTileForUnit(battle, unit, node.x, node.y);
    const approach = -distanceToNearestFoe(battle, unit, node.x, node.y) * 1.15;
    const total = (plan ? plan.score : 0) + tileScore + approach - node.cost * 0.12;
    if (!bestOverall || total > bestOverall.total) bestOverall = { total, node, plan };
  }
  if (!bestOverall) return events;
  const { node, plan } = bestOverall;
  if (node.x !== unit.x || node.y !== unit.y) moveUnit(battle, unit, node.x, node.y, events);
  if (battle.over || unit.hp <= 0) return events;
  if (plan && plan.score > 2.5) {
    // Re-aim: targets may have moved (overwatch shoves etc.); fall back to basic.
    const ok = useAbility(battle, unit, plan.ability, plan.tx, plan.ty, events);
    if (!ok) {
      const retry = bestPlanFromTile(battle, unit, unit.x, unit.y);
      if (retry && retry.score > 2.5) useAbility(battle, unit, retry.ability, retry.tx, retry.ty, events);
    }
  } else if (unit.abilities[0].maxRange >= 2 && distanceToNearestFoe(battle, unit) <= 6) {
    setOverwatch(battle, unit, events);
  }
  return events;
}
