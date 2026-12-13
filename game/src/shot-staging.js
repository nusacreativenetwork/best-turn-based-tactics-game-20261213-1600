// shot-staging.js — ?shot= modes stage REAL engine states for screenshots:
// units are placed, damaged and buffed through the same structures play uses.
import { createBattle, refreshIntents } from './battle-engine.js';
import { MISSIONS } from './campaign-missions.js';
import { computeMoveRange, abilityRangeTiles } from './pathfinding-move-range.js';
import { forecastAttack } from './damage-forecast.js';
import { tilesInRadius, unitAt } from './grid-and-terrain.js';

function place(battle, cls, x, y, hp = null) {
  const unit = battle.units.find(u => u.cls === cls && u.hp > 0 && !u._staged);
  if (!unit) return null;
  unit.x = x; unit.y = y; unit.px = x; unit.py = y; unit._staged = true;
  if (hp != null) unit.hp = hp;
  return unit;
}
function setActive(battle, unit) {
  battle.order = [unit.id, ...battle.order.filter(id => id !== unit.id)];
  battle.turnIndex = 0;
  unit.moveLeft = unit.move; unit.acted = false;
}
function aoeForecastFor(battle, unit, ability, tx, ty) {
  const targets = [];
  for (const t of tilesInRadius(tx, ty, ability.radius || 1)) {
    const victim = unitAt(battle, t.x, t.y);
    if (victim && victim.side !== unit.side)
      targets.push({ defender: victim, forecast: forecastAttack(battle, unit, victim, ability) });
  }
  const ignitesOil = tilesInRadius(tx, ty, ability.radius || 1)
    .some(t => battle.overlays[`${t.x},${t.y}`]?.oil);
  return { ability, targets, ignitesOil };
}

// Cover: mid-battle mission 2 — archer on a hill, move + attack overlays,
// forecast open on a hollow archer in forest cover, intents showing.
export function stageCoverShot(seed = 7) {
  const battle = createBattle(MISSIONS[1], seed);
  battle.round = 3;
  const knight = place(battle, 'knight', 5, 5, 27); knight.shield = 6;
  const archer = place(battle, 'archer', 1, 1); // on the ember rise (hill)
  place(battle, 'pyro', 3, 4, 18);
  place(battle, 'storm', 4, 6, 21);
  place(battle, 'engineer', 3, 6, 22);
  place(battle, 'wolf', 6, 4, 11);
  place(battle, 'wolf', 7, 6, 16);
  const hollow = place(battle, 'hollow', 10, 3, 14); // in charwood cover
  place(battle, 'hollow', 10, 5, 18);
  place(battle, 'brute', 8, 5, 31);
  place(battle, 'wraith', 6, 7, 15);
  place(battle, 'wolf', 9, 2, 9);
  setActive(battle, archer);
  refreshIntents(battle);
  battle.log = ['Wren takes the high ground — bow range 5.', 'Pell slicks the crossing with oil.', 'Iskra is ready to ignite it.'];
  const ability = archer.abilities[0];
  return {
    battle, active: archer, selectedAbility: 0,
    moveRange: computeMoveRange(battle, archer),
    attackTiles: abilityRangeTiles(battle, archer, ability),
    hover: { x: hollow.x, y: hollow.y },
    forecast: { attacker: archer, defender: hollow, ability, forecast: forecastAttack(battle, archer, hollow, ability) },
  };
}
// AoE combo: pyromancer fireball over an oil slick with wet foes.
export function stageAoeShot(seed = 7) {
  const battle = createBattle(MISSIONS[1], seed);
  battle.round = 2;
  place(battle, 'knight', 4, 5, 30);
  place(battle, 'archer', 2, 2);
  const pyro = place(battle, 'pyro', 3, 3);
  place(battle, 'storm', 3, 6);
  place(battle, 'engineer', 5, 5, 23);
  const wolf = place(battle, 'wolf', 6, 3, 13);
  place(battle, 'brute', 7, 4, 36);
  place(battle, 'hollow', 8, 3, 18);
  place(battle, 'wolf', 6, 4, 16);
  place(battle, 'wraith', 5, 2, 17);
  place(battle, 'hollow', 10, 5);
  place(battle, 'wolf', 9, 6);
  setActive(battle, pyro);
  refreshIntents(battle);
  battle.log = ['Oil slick under the pack — one spark…', 'Wraith in the mirewater: WET, conducts lightning.'];
  const ability = pyro.abilities[1]; // fireball
  const tx = 7, ty = 3;
  return {
    battle, active: pyro, selectedAbility: 1,
    moveRange: computeMoveRange(battle, pyro),
    attackTiles: abilityRangeTiles(battle, pyro, ability),
    aoeTiles: tilesInRadius(tx, ty, 1),
    hover: { x: tx, y: ty },
    aoeForecast: aoeForecastFor(battle, pyro, ability, tx, ty),
    _wolf: wolf,
  };
}
// Boss: mission 3, Ember Warden enraged with boss bar, squad closing in.
export function stageBossShot(seed = 7) {
  const battle = createBattle(MISSIONS[2], seed);
  battle.round = 5;
  const knight = place(battle, 'knight', 7, 4, 19); knight.shield = 5;
  place(battle, 'archer', 4, 2, 16);
  const pyro = place(battle, 'pyro', 5, 5, 14);
  place(battle, 'storm', 5, 3, 18);
  place(battle, 'engineer', 6, 6, 20);
  const boss = place(battle, 'boss', 9, 4, 34); boss.enraged = true;
  place(battle, 'hollow', 10, 2, 12);
  place(battle, 'hollow', 10, 6, 18);
  place(battle, 'wolf', 8, 2, 10);
  place(battle, 'brute', 8, 5, 28);
  place(battle, 'wraith', 6, 7, 13);
  setActive(battle, pyro);
  refreshIntents(battle);
  battle.log = ['The Ember Warden enrages!', 'Ser Branna holds the gate stones.'];
  const ability = pyro.abilities[1];
  return {
    battle, active: pyro, selectedAbility: 1,
    moveRange: computeMoveRange(battle, pyro),
    attackTiles: abilityRangeTiles(battle, pyro, ability),
    aoeTiles: tilesInRadius(8, 4, 1),
    hover: { x: 8, y: 4 },
    aoeForecast: aoeForecastFor(battle, pyro, ability, 8, 4),
    _boss: boss,
  };
}
export function stageCampaignShot() {
  return {
    campaign: { missionIndex: 1, completed: 1, bonusHp: 6, bonusDmg: 0, bonusMove: 0, bonusHit: 0, startShield: 0, squadHp: { knight: 31, archer: 20, pyro: 17, storm: 21, engineer: 24 } },
    upgradeChoices: [
      { id: 'vitality', name: 'Ember Vitality', icon: '♥', desc: 'Whole squad +6 max HP and heal 6.' },
      { id: 'edge', name: 'Sharpened Edge', icon: '⚔', desc: 'Whole squad +1 damage on every attack.' },
      { id: 'swift', name: 'Swift Boots', icon: '➤', desc: 'Whole squad +1 move. Initiative +1.' },
    ],
  };
}
