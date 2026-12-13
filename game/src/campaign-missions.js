// campaign-missions.js — three linked missions across the Ashen Vale.
// Legend: . plain  f charwood  h ember rise  w mirewater  r ruin  v ember vent  g gate
export const MISSIONS = [
  {
    id: 1, name: 'Mission 1 — The Charwood Road', short: 'CHARWOOD ROAD',
    objective: 'Defeat all Ashen Vale creatures', objectiveKind: 'defeat-all',
    story: 'Wolves and hollow things block the old road through the charwood.',
    rows: [
      '....ff......',
      '..f....hh...',
      '....rr..f...',
      '.ww....ff.h.',
      '.ww..v......',
      '....ff..rr..',
      '..h....f....',
      '......ww..f.',
      '...f..ww....',
    ],
    squad: [[1, 7], [0, 5], [1, 4], [0, 3], [2, 6]],
    enemies: [
      ['wolf', 9, 2], ['wolf', 10, 4], ['wolf', 9, 6],
      ['hollow', 10, 1], ['hollow', 11, 6], ['wraith', 8, 4],
    ],
  },
  {
    id: 2, name: 'Mission 2 — Mire of Embers', short: 'MIRE OF EMBERS',
    objective: 'Defeat all foes — oil + fire, lightning + water', objectiveKind: 'defeat-all',
    story: 'Oil seeps through the mire. One spark could clear the crossing — or cook the squad.',
    rows: [
      '...ff...hh..',
      '.h....rr..f.',
      '....ww......',
      '..f.ww..v.ff',
      '....ww......',
      '.rr...ff..h.',
      '....v....f..',
      '..hh..ww....',
      '......ww..ff',
    ],
    squad: [[1, 6], [0, 4], [1, 3], [2, 5], [0, 7]],
    enemies: [
      ['wolf', 8, 3], ['wolf', 9, 5], ['hollow', 10, 2], ['hollow', 11, 5],
      ['brute', 9, 4], ['wraith', 7, 6], ['wolf', 10, 7],
    ],
    startingOil: [[6, 3], [7, 3], [6, 4], [7, 4], [8, 4]],
  },
  {
    id: 3, name: 'Mission 3 — The Vale Gate', short: 'THE VALE GATE',
    objective: 'Defeat the EMBER WARDEN at the gate', objectiveKind: 'defeat-boss',
    story: 'The gate guardian wakes. Break it, and the Vale road opens.',
    rows: [
      '....ff..hh..',
      '..h....rr...',
      '....v.......',
      '.ff....gg.f.',
      '....rr.gg...',
      '.ww....gg.h.',
      '....f.......',
      '..hh...v..f.',
      '......ff....',
    ],
    squad: [[1, 5], [0, 3], [1, 2], [0, 6], [2, 4]],
    enemies: [
      ['boss', 9, 4], ['hollow', 10, 2], ['hollow', 10, 6],
      ['wolf', 8, 2], ['brute', 7, 4], ['wraith', 6, 7],
    ],
    startingOil: [[6, 3], [6, 5]],
  },
];

export const UPGRADES = [
  { id: 'vitality', name: 'Ember Vitality', icon: '♥', desc: 'Whole squad +6 max HP and heal 6.' },
  { id: 'edge', name: 'Sharpened Edge', icon: '⚔', desc: 'Whole squad +1 damage on every attack.' },
  { id: 'swift', name: 'Swift Boots', icon: '➤', desc: 'Whole squad +1 move. Initiative +1.' },
  { id: 'ward', name: 'Warding Charm', icon: '⛨', desc: 'Start each mission with Shield 5.' },
  { id: 'focus', name: 'Battle Focus', icon: '⌖', desc: 'Whole squad +5% hit chance.' },
  { id: 'secondwind', name: 'Second Wind', icon: '✚', desc: 'Heal the squad fully between missions.' },
];
export function upgradeChoicesFor(missionIndex, rng) {
  const pool = [...UPGRADES];
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  return out;
}
