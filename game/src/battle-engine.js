// battle-engine.js — battle state and every rule that resolves an activation.
// Pure logic (no DOM): the renderer animates the events this returns.
import { parseTerrainMap, terrainAt, unitAt, livingUnits, tileKey, manhattan, tilesInRadius } from './grid-and-terrain.js';
import { ALL_CLASSES, SQUAD_NAMES } from './unit-classes.js';
import { computeMoveRange, pathTo, canTargetTile } from './pathfinding-move-range.js';
import { forecastAttack, counterattackFor } from './damage-forecast.js';
import { coatOil, igniteTile, igniteArea, chainLightningTargets, shoveUnit, overlayAt, tickOverlaysAtRoundEnd } from './elemental-combos.js';
import { buildInitiativeOrder, activeUnit, advanceTurn } from './turn-order-initiative.js';
import { createSeededRandom } from './seeded-random.js';

let nextUnitId = 1;
export function makeUnit(clsKey, side, x, y, campaign = null) {
  const def = ALL_CLASSES[clsKey];
  const unit = {
    id: nextUnitId++, cls: clsKey, side, x, y, px: x, py: y,
    name: side === 'player' ? SQUAD_NAMES[clsKey] : def.name,
    className: def.name, short: def.short, color: def.color, accent: def.accent,
    hp: def.hp, maxHp: def.hp, move: def.move, moveLeft: def.move,
    initiative: def.initiative, abilities: def.abilities, cooldowns: {},
    shield: 0, wet: 0, burning: 0, slow: 0, overwatch: false, acted: false,
    dmgBonus: 0, hitBonus: 0, enraged: false, boss: !!def.boss, intent: null, flash: 0,
  };
  if (campaign && side === 'player') {
    unit.maxHp += campaign.bonusHp; unit.hp = Math.min(unit.maxHp, campaign.squadHp[clsKey] ?? unit.maxHp);
    unit.move += campaign.bonusMove; unit.initiative += campaign.bonusMove;
    unit.dmgBonus = campaign.bonusDmg; unit.hitBonus = campaign.bonusHit;
    unit.shield = campaign.startShield;
  }
  return unit;
}
export function createBattle(mission, seed = 7, campaign = null) {
  nextUnitId = 1;
  const battle = {
    mission, tiles: parseTerrainMap(mission.rows), overlays: {}, units: [],
    round: 1, order: [], turnIndex: 0, roundEnded: false, over: null,
    rng: createSeededRandom(seed), seed, log: [], stats: { damageDealt: 0, damageTaken: 0, kills: 0, fallen: 0 },
    fx: [], floaters: [], shake: 0,
  };
  const squadKeys = ['knight', 'archer', 'pyro', 'storm', 'engineer'];
  mission.squad.forEach(([x, y], i) => battle.units.push(makeUnit(squadKeys[i], 'player', x, y, campaign)));
  mission.enemies.forEach(([cls, x, y]) => battle.units.push(makeUnit(cls, 'enemy', x, y)));
  for (const [x, y] of mission.startingOil || []) battle.overlays[tileKey(x, y)] = { oil: true };
  battle.order = buildInitiativeOrder(battle.units);
  battle.turnIndex = 0;
  beginActivation(battle, activeUnit(battle), []);
  refreshIntents(battle);
  logLine(battle, `${mission.name} — ${mission.objective}.`);
  return battle;
}
export function logLine(battle, text) { battle.log.unshift(text); battle.log = battle.log.slice(0, 6); }

export function beginActivation(battle, unit, events) {
  if (!unit || unit.hp <= 0) return;
  unit.moveLeft = Math.max(0, unit.move - (unit.slow || 0));
  unit.slow = 0; unit.acted = false; unit.overwatch = false;
  for (const k of Object.keys(unit.cooldowns)) if (unit.cooldowns[k] > 0) unit.cooldowns[k]--;
  const terrain = terrainAt(battle, unit.x, unit.y).key;
  if (terrain === 'water') unit.wet = 2;
  if (unit.wet > 0) unit.wet--;
  const overlay = overlayAt(battle, unit.x, unit.y);
  if (overlay?.fire > 0) { events.push({ type: 'hazard', unitId: unit.id, text: 'BURNING GROUND' }); dealDamage(battle, unit, 4, events, 'fire'); }
  if (terrain === 'vent') { events.push({ type: 'hazard', unitId: unit.id, text: 'EMBER VENT' }); dealDamage(battle, unit, 4, events, 'fire'); }
  if (unit.burning > 0) { unit.burning--; dealDamage(battle, unit, 3, events, 'fire'); }
  checkBattleEnd(battle, events);
}
export function endActivation(battle, events) {
  if (battle.over) return null;
  battle.roundEnded = false;
  const next = advanceTurn(battle);
  if (battle.roundEnded) tickOverlaysAtRoundEnd(battle);
  if (next) beginActivation(battle, next, events);
  refreshIntents(battle);
  checkBattleEnd(battle, events);
  return next;
}
export function dealDamage(battle, unit, amount, events, kind = 'hit') {
  if (unit.hp <= 0 || amount <= 0) return 0;
  let remaining = amount;
  if (unit.shield > 0) { const absorbed = Math.min(unit.shield, remaining); unit.shield -= absorbed; remaining -= absorbed; }
  unit.hp -= remaining;
  unit.flash = 1;
  events.push({ type: 'damage', unitId: unit.id, amount, kind, x: unit.x, y: unit.y });
  if (unit.side === 'player') battle.stats.damageTaken += amount; else battle.stats.damageDealt += amount;
  if (unit.boss && !unit.enraged && unit.hp > 0 && unit.hp < unit.maxHp / 2) {
    unit.enraged = true;
    events.push({ type: 'combo', text: 'EMBER WARDEN ENRAGED!', x: unit.x, y: unit.y });
    logLine(battle, 'The Ember Warden enrages — its blows hit harder!');
  }
  if (unit.hp <= 0) {
    unit.hp = 0; unit.overwatch = false;
    events.push({ type: 'death', unitId: unit.id, x: unit.x, y: unit.y });
    logLine(battle, `${unit.name} has fallen.`);
    if (unit.side === 'enemy') battle.stats.kills++; else battle.stats.fallen++;
  }
  return remaining;
}
export function healUnit(battle, unit, amount, events) {
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  events.push({ type: 'heal', unitId: unit.id, amount: healed, x: unit.x, y: unit.y });
  return healed;
}

// Move along a legal path; overwatchers may react as the unit crosses their range.
export function moveUnit(battle, unit, destX, destY, events) {
  const range = computeMoveRange(battle, unit);
  const node = range.get(tileKey(destX, destY));
  if (!node || node.cost === 0) return false;
  const path = pathTo(range, destX, destY);
  unit.moveLeft -= node.cost;
  unit.x = destX; unit.y = destY;
  events.push({ type: 'move', unitId: unit.id, path });
  if (terrainAt(battle, destX, destY).key === 'water') { unit.wet = 2; events.push({ type: 'combo', text: 'WET', x: destX, y: destY }); }
  // Overwatch reactions.
  for (const watcher of livingUnits(battle)) {
    if (watcher.side === unit.side || !watcher.overwatch || unit.hp <= 0) continue;
    const basic = watcher.abilities[0];
    const d = manhattan(watcher.x, watcher.y, unit.x, unit.y);
    const maxR = basic.maxRange + (basic.bow && terrainAt(battle, watcher.x, watcher.y).height > 0 ? 1 : 0);
    if (d < basic.minRange || d > maxR) continue;
    watcher.overwatch = false;
    events.push({ type: 'combo', text: 'OVERWATCH!', x: watcher.x, y: watcher.y });
    resolveStrike(battle, watcher, unit, basic, events, { reaction: true, noCounter: true });
  }
  checkBattleEnd(battle, events);
  return true;
}

export function resolveStrike(battle, attacker, defender, ability, events, opts = {}) {
  const forecast = forecastAttack(battle, attacker, defender, ability);
  events.push({ type: 'attack', attackerId: attacker.id, defenderId: defender.id, ability: ability.id, kind: ability.kind });
  const roll = battle.rng.int(1, 100);
  if (roll > forecast.hit) {
    events.push({ type: 'miss', unitId: defender.id, x: defender.x, y: defender.y, reason: forecast.missReason });
    logLine(battle, `${attacker.name}'s ${ability.name} misses — ${forecast.missReason}.`);
    return { hit: false, forecast };
  }
  const crit = battle.rng.chance(0.10);
  let dmg = battle.rng.int(forecast.dmgLo, forecast.dmgHi);
  if (crit) { dmg = Math.round(dmg * 1.5); events.push({ type: 'combo', text: 'CRITICAL!', x: defender.x, y: defender.y }); }
  dealDamage(battle, defender, dmg, events, ability.lightning ? 'lightning' : ability.fire ? 'fire' : 'hit');
  logLine(battle, `${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (critical!)' : ''}.`);
  if (ability.slow && defender.hp > 0) defender.slow = Math.max(defender.slow, ability.slow);
  if (ability.fire || ability.ignite) igniteTile(battle, defender.x, defender.y, events);
  if (ability.shove && defender.hp > 0) {
    const result = shoveUnit(battle, defender, attacker.x, attacker.y, ability.shove, events);
    if (result.collision) dealDamage(battle, defender, 3, events, 'hit');
    if (result.hazard === 'fire' || result.hazard === 'vent') dealDamage(battle, defender, 4, events, 'fire');
    if (result.hazard === 'water') defender.wet = 2;
    if (result.hazard) events.push({ type: 'combo', text: `SHOVED INTO ${result.hazard.toUpperCase()}!`, x: defender.x, y: defender.y });
  }
  // Counterattack.
  if (!opts.noCounter && defender.hp > 0 && attacker.hp > 0) {
    const counter = counterattackFor(battle, defender, attacker);
    if (counter && battle.rng.chance(0.65)) {
      events.push({ type: 'combo', text: 'COUNTER!', x: defender.x, y: defender.y });
      resolveStrike(battle, defender, attacker, counter, events, { noCounter: true });
    }
  }
  checkBattleEnd(battle, events);
  return { hit: true, dmg, crit, forecast };
}

// Use an ability on a tile. Returns true when the action was spent.
export function useAbility(battle, unit, ability, tx, ty, events) {
  if (unit.acted || (unit.cooldowns[ability.id] || 0) > 0) return false;
  if (ability.kind !== 'self' && !canTargetTile(battle, unit, ability, tx, ty)) return false;
  unit.acted = true;
  if (ability.cooldown) unit.cooldowns[ability.id] = ability.cooldown + 1;
  const target = unitAt(battle, tx, ty);

  if (ability.kind === 'melee' || ability.kind === 'ranged') {
    if (!target || target.side === unit.side) return refund(unit, ability);
    resolveStrike(battle, unit, target, ability, events);
  } else if (ability.kind === 'aoe' || ability.kind === 'aoe-self') {
    const cx = ability.kind === 'aoe-self' ? unit.x : tx, cy = ability.kind === 'aoe-self' ? unit.y : ty;
    const tiles = tilesInRadius(cx, cy, ability.radius || 1);
    events.push({ type: 'aoe', x: cx, y: cy, tiles, ability: ability.id });
    if (ability.ignite) igniteArea(battle, tiles, events);
    for (const t of tiles) {
      const victim = unitAt(battle, t.x, t.y);
      if (victim && victim.id !== unit.id) resolveStrike(battle, unit, victim, ability, events, { noCounter: true });
    }
    battle.shake = Math.max(battle.shake, 6);
  } else if (ability.kind === 'chain') {
    if (!target || target.side === unit.side) return refund(unit, ability);
    const targets = chainLightningTargets(battle, unit, target, 2);
    events.push({ type: 'chain', fromId: unit.id, targetIds: targets.map(t => t.id) });
    targets.forEach((t, i) => {
      const scaled = i === 0 ? ability : { ...ability, dmg: [Math.max(2, ability.dmg[0] - i * 2), Math.max(3, ability.dmg[1] - i * 2)] };
      resolveStrike(battle, unit, t, scaled, events, { noCounter: true });
    });
    if (targets.length > 1) events.push({ type: 'combo', text: `CHAIN ×${targets.length}!`, x: target.x, y: target.y });
  } else if (ability.kind === 'tile' && ability.oil) {
    coatOil(battle, tilesInRadius(tx, ty, ability.radius || 1), events);
    logLine(battle, `${unit.name} slicks the ground with oil.`);
  } else if (ability.kind === 'tile') { // kindle
    igniteTile(battle, tx, ty, events);
    const victim = unitAt(battle, tx, ty);
    if (victim && victim.id !== unit.id) dealDamage(battle, victim, 4, events, 'fire');
    logLine(battle, `${unit.name} kindles the ground.`);
  } else if (ability.kind === 'heal') {
    if (!target || target.side !== unit.side) return refund(unit, ability);
    healUnit(battle, target, battle.rng.int(ability.dmg[0], ability.dmg[1]), events);
    logLine(battle, `${unit.name} patches up ${target.name}.`);
  } else if (ability.kind === 'self') {
    resolveSelfAbility(battle, unit, ability, events);
  }
  checkBattleEnd(battle, events);
  refreshIntents(battle);
  return true;
}
function refund(unit, ability) { unit.acted = false; if (ability.cooldown) unit.cooldowns[ability.id] = 0; return false; }
function resolveSelfAbility(battle, unit, ability, events) {
  if (ability.id === 'shieldwall') {
    unit.shield += 8;
    for (const ally of livingUnits(battle, unit.side))
      if (ally.id !== unit.id && manhattan(ally.x, ally.y, unit.x, unit.y) === 1) ally.shield += 4;
    events.push({ type: 'combo', text: 'SHIELD WALL', x: unit.x, y: unit.y });
    logLine(battle, `${unit.name} raises a shield wall.`);
  } else if (ability.id === 'phase') {
    const foes = livingUnits(battle, unit.side === 'enemy' ? 'player' : 'enemy').sort((a, b) => a.hp - b.hp);
    const prey = foes[0];
    if (prey) {
      const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [prey.x + dx, prey.y + dy])
        .filter(([x, y]) => terrainAt(battle, x, y).passable && !unitAt(battle, x, y));
      if (spots.length) { [unit.x, unit.y] = spots[0]; unit.px = unit.x; unit.py = unit.y; }
    }
    events.push({ type: 'combo', text: 'PHASE STEP', x: unit.x, y: unit.y });
  } else if (ability.id === 'summon') {
    let spawned = 0;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0]]) {
      if (spawned >= 2) break;
      const x = unit.x + dx, y = unit.y + dy;
      if (terrainAt(battle, x, y).passable && !unitAt(battle, x, y)) {
        const wolf = makeUnit('wolf', unit.side, x, y);
        battle.units.push(wolf); battle.order.push(wolf.id); spawned++;
      }
    }
    events.push({ type: 'combo', text: 'ASH WOLVES CALLED!', x: unit.x, y: unit.y });
    logLine(battle, 'The Ember Warden calls ash wolves!');
  }
}
export function setOverwatch(battle, unit, events) {
  if (unit.acted) return false;
  unit.acted = true; unit.overwatch = true;
  events.push({ type: 'combo', text: 'OVERWATCH SET', x: unit.x, y: unit.y });
  logLine(battle, `${unit.name} watches for movement.`);
  return true;
}
export function checkBattleEnd(battle, events) {
  if (battle.over) return battle.over;
  const players = livingUnits(battle, 'player').length;
  const enemies = livingUnits(battle, 'enemy').length;
  const bossAlive = battle.units.some(u => u.boss && u.hp > 0);
  if (players === 0) battle.over = 'defeat';
  else if (battle.mission.objectiveKind === 'defeat-boss' ? !bossAlive : enemies === 0) battle.over = 'victory';
  if (battle.over) events.push({ type: 'battle-end', result: battle.over });
  return battle.over;
}
// Enemy intent telegraphs: what each foe means to do next activation.
export function refreshIntents(battle) {
  for (const unit of battle.units) {
    if (unit.side !== 'enemy' || unit.hp <= 0) { unit.intent = null; continue; }
    const foes = livingUnits(battle, 'player');
    if (!foes.length) { unit.intent = null; continue; }
    const nearest = foes.sort((a, b) => manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y))[0];
    const d = manhattan(unit.x, unit.y, nearest.x, nearest.y);
    const basic = unit.abilities[0];
    if (unit.boss && unit.enraged && (unit.cooldowns.summon || 0) <= 0) unit.intent = { icon: '♞', text: 'CALL WOLVES' };
    else if (d <= basic.maxRange && d >= basic.minRange) unit.intent = { icon: '⚔', text: `ATTACK ${nearest.short}` };
    else if (unit.cls === 'brute' || unit.boss) unit.intent = { icon: '⚡', text: 'CHARGE' };
    else if (unit.cls === 'hollow') unit.intent = { icon: '⌖', text: 'TAKE COVER' };
    else unit.intent = { icon: '➜', text: `HUNT ${nearest.short}` };
  }
}
export { activeUnit };
