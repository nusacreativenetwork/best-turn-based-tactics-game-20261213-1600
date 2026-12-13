// turn-order-initiative.js — per-unit activations in initiative order, not side phases.
export function buildInitiativeOrder(units) {
  return units.filter(u => u.hp > 0)
    .sort((a, b) => (b.initiative - a.initiative) || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1))
    .map(u => u.id);
}
export function activeUnit(battle) {
  return battle.units.find(u => u.id === battle.order[battle.turnIndex]) || null;
}
export function upcomingOrder(battle, count = 14) {
  const alive = battle.order.filter(id => battle.units.find(u => u.id === id)?.hp > 0);
  const idx = Math.max(0, alive.indexOf(battle.order[battle.turnIndex]));
  const rotated = [...alive.slice(idx), ...alive.slice(0, idx)];
  return rotated.slice(0, count).map(id => battle.units.find(u => u.id === id));
}
export function advanceTurn(battle) {
  // Skip the dead; wrap into a new round when the order is exhausted.
  for (let guard = 0; guard < 64; guard++) {
    battle.turnIndex++;
    if (battle.turnIndex >= battle.order.length) {
      battle.turnIndex = 0;
      battle.round++;
      battle.order = buildInitiativeOrder(battle.units);
      battle.roundEnded = true;
    }
    const unit = activeUnit(battle);
    if (unit && unit.hp > 0) return unit;
  }
  return null;
}
