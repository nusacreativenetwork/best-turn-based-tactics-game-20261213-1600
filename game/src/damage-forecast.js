// damage-forecast.js — every modifier named, so a miss always explains itself.
import { terrainAt, manhattan } from './grid-and-terrain.js';
import { isWet, overlayAt } from './elemental-combos.js';

// forecastAttack -> {hit, dmgLo, dmgHi, crit, lines:[{label,value}], missReason, lethal, counter}
export function forecastAttack(battle, attacker, defender, ability) {
  const lines = [{ label: 'Base', value: ability.hit }];
  let hit = ability.hit;
  const atkTerrain = terrainAt(battle, attacker.x, attacker.y);
  const defTerrain = terrainAt(battle, defender.x, defender.y);
  const ranged = ability.kind !== 'melee';
  if (ranged && defTerrain.cover > 0) { hit -= defTerrain.cover; lines.push({ label: `${defTerrain.name} cover`, value: -defTerrain.cover }); }
  if (atkTerrain.height > defTerrain.height) { hit += 10; lines.push({ label: 'High ground', value: 10 }); }
  if (defTerrain.height > atkTerrain.height) { hit -= 10; lines.push({ label: 'Target on high ground', value: -10 }); }
  // Flanking: another ally of the attacker stands beside the defender.
  const flanker = battle.units.some(u => u.hp > 0 && u.id !== attacker.id && u.side === attacker.side
    && manhattan(u.x, u.y, defender.x, defender.y) === 1);
  if (flanker) { hit += 15; lines.push({ label: 'Flanking ally', value: 15 }); }
  if (attacker.hitBonus) { hit += attacker.hitBonus; lines.push({ label: 'Battle Focus', value: attacker.hitBonus }); }
  if (defender.cls === 'wraith' && ranged) { hit -= 10; lines.push({ label: 'Wraith phase', value: -10 }); }
  hit = Math.max(5, Math.min(100, hit));

  let dmgLo = ability.dmg[0], dmgHi = ability.dmg[1];
  const dmgNotes = [];
  if (atkTerrain.height > defTerrain.height) { dmgLo += 2; dmgHi += 2; dmgNotes.push('high ground +2'); }
  if (attacker.dmgBonus) { dmgLo += attacker.dmgBonus; dmgHi += attacker.dmgBonus; dmgNotes.push(`edge +${attacker.dmgBonus}`); }
  if (ability.lightning && isWet(battle, defender)) { dmgLo += 3; dmgHi += 3; dmgNotes.push('WET conducts +3'); }
  if (attacker.cls === 'wolf') {
    const pack = battle.units.some(u => u.hp > 0 && u.id !== attacker.id && u.cls === 'wolf'
      && manhattan(u.x, u.y, defender.x, defender.y) <= 1);
    if (pack) { dmgLo += 2; dmgHi += 2; dmgNotes.push('pack +2'); }
  }
  if (attacker.enraged) { dmgLo += 3; dmgHi += 3; dmgNotes.push('enraged +3'); }
  if (overlayAt(battle, defender.x, defender.y)?.oil && ability.fire) dmgNotes.push('oil will ignite!');

  const worst = lines.filter(l => l.value < 0).sort((a, b) => a.value - b.value)[0];
  const counterAbility = defender.hp > 0 ? counterattackFor(battle, defender, attacker) : null;
  return {
    hit, dmgLo, dmgHi, crit: 10, lines, dmgNotes,
    missReason: worst ? worst.label.toLowerCase() : 'the shot went wide',
    lethal: dmgLo >= defender.hp + (defender.shield || 0),
    maybeLethal: dmgHi >= defender.hp + (defender.shield || 0),
    counter: counterAbility ? { name: counterAbility.name, dmg: counterAbility.dmg } : null,
    flanking: flanker,
  };
}
export function counterattackFor(battle, defender, attacker) {
  const basic = defender.abilities[0];
  const d = manhattan(defender.x, defender.y, attacker.x, attacker.y);
  const maxR = basic.maxRange + (basic.bow && terrainAt(battle, defender.x, defender.y).height > 0 ? 1 : 0);
  if (d < basic.minRange || d > maxR) return null;
  if (basic.kind !== 'melee' && basic.kind !== 'ranged') return null;
  return basic;
}
export function expectedDamage(forecast) {
  return (forecast.hit / 100) * ((forecast.dmgLo + forecast.dmgHi) / 2) * 1.05;
}
