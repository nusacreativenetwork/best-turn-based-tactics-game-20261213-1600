// unit-classes.js — five Warden classes and five Ashen Vale enemy kinds.
// Every class: a basic attack, two abilities with cooldowns, distinct silhouette + palette.
export const PLAYER_CLASSES = {
  knight: {
    key: 'knight', name: 'Warden Knight', short: 'KNIGHT', hp: 34, move: 4, initiative: 12,
    color: '#3e7cb1', accent: '#ffd166', silhouette: 'shield-sword-plume',
    blurb: 'Armoured front line. Holds ground, breaks charges.',
    abilities: [
      { id: 'slash', name: 'Oath Slash', icon: '⚔', kind: 'melee', minRange: 1, maxRange: 1, hit: 90, dmg: [7, 10], cooldown: 0, desc: 'Reliable sword strike.' },
      { id: 'shieldwall', name: 'Shield Wall', icon: '⛨', kind: 'self', minRange: 0, maxRange: 0, hit: 100, dmg: [0, 0], cooldown: 3, desc: 'Gain Shield 8; adjacent allies gain Shield 4.' },
      { id: 'sunder', name: 'Sundering Blow', icon: '✦', kind: 'melee', minRange: 1, maxRange: 1, hit: 80, dmg: [10, 14], cooldown: 2, shove: 1, desc: 'Heavy hit that shoves the target 1 tile.' },
    ],
  },
  archer: {
    key: 'archer', name: 'Longbow Archer', short: 'ARCHER', hp: 22, move: 5, initiative: 16,
    color: '#4c956c', accent: '#e9f5db', silhouette: 'hood-longbow',
    blurb: 'Range 2–4. Hills extend her bow to 5.',
    abilities: [
      { id: 'shot', name: 'Long Shot', icon: '➶', kind: 'ranged', minRange: 2, maxRange: 4, hit: 85, dmg: [6, 9], cooldown: 0, bow: true, desc: 'Precise arrow. Dead zone up close.' },
      { id: 'pinning', name: 'Pinning Arrow', icon: '⌖', kind: 'ranged', minRange: 2, maxRange: 4, hit: 80, dmg: [4, 6], cooldown: 2, bow: true, slow: 2, desc: 'Pins the target: −2 move next turn.' },
      { id: 'volley', name: 'Ember Volley', icon: '☄', kind: 'aoe', minRange: 2, maxRange: 4, hit: 75, dmg: [4, 7], cooldown: 3, radius: 1, ignite: true, desc: 'Arcing fire arrows, 3×3. Ignites oil.' },
    ],
  },
  pyro: {
    key: 'pyro', name: 'Pyromancer', short: 'PYRO', hp: 20, move: 4, initiative: 13,
    color: '#d1495b', accent: '#ffb703', silhouette: 'pointed-hat-staff',
    blurb: 'Turns oil slicks into walls of fire.',
    abilities: [
      { id: 'bolt', name: 'Ember Bolt', icon: '✺', kind: 'ranged', minRange: 1, maxRange: 3, hit: 85, dmg: [5, 8], cooldown: 0, fire: true, desc: 'Single-target fire. Ignites oil.' },
      { id: 'fireball', name: 'Fireball', icon: '●', kind: 'aoe', minRange: 1, maxRange: 4, hit: 80, dmg: [7, 10], cooldown: 2, radius: 1, ignite: true, desc: 'Explodes 3×3. Ignites oil, leaves fire.' },
      { id: 'kindle', name: 'Kindle', icon: '♨', kind: 'tile', minRange: 1, maxRange: 3, hit: 100, dmg: [0, 0], cooldown: 1, desc: 'Set a tile ablaze for 2 rounds.' },
    ],
  },
  storm: {
    key: 'storm', name: 'Stormcaller', short: 'STORM', hp: 21, move: 4, initiative: 15,
    color: '#6c5ce7', accent: '#aef1ff', silhouette: 'tall-hood-lightning-staff',
    blurb: 'Lightning leaps between wet foes.',
    abilities: [
      { id: 'arc', name: 'Arc Spark', icon: 'ϟ', kind: 'ranged', minRange: 1, maxRange: 3, hit: 88, dmg: [5, 7], cooldown: 0, lightning: true, desc: 'Lightning. +3 vs WET targets.' },
      { id: 'chain', name: 'Chain Lightning', icon: '⚡', kind: 'chain', minRange: 1, maxRange: 4, hit: 85, dmg: [6, 8], cooldown: 3, lightning: true, desc: 'Leaps to 2 nearby foes; wet foes conduct farther.' },
      { id: 'gale', name: 'Gale Shove', icon: '≋', kind: 'ranged', minRange: 1, maxRange: 2, hit: 90, dmg: [2, 4], cooldown: 1, shove: 2, desc: 'Blast a foe 2 tiles — into fire, water or walls.' },
    ],
  },
  engineer: {
    key: 'engineer', name: 'Field Engineer', short: 'ENGINEER', hp: 25, move: 5, initiative: 14,
    color: '#e07a2f', accent: '#ffe8c2', silhouette: 'goggles-backpack-wrench',
    blurb: 'Oil, shoves and battlefield repairs.',
    abilities: [
      { id: 'wrench', name: 'Wrench Swing', icon: '⚒', kind: 'melee', minRange: 1, maxRange: 1, hit: 88, dmg: [5, 7], cooldown: 0, desc: 'Trusty wrench, applied firmly.' },
      { id: 'oil', name: 'Oil Flask', icon: '◍', kind: 'tile', minRange: 1, maxRange: 3, hit: 100, dmg: [0, 0], cooldown: 1, radius: 1, oil: true, desc: 'Coat 3×3 in oil. Fire ignites the whole slick.' },
      { id: 'patch', name: 'Patch Up', icon: '✚', kind: 'heal', minRange: 0, maxRange: 2, hit: 100, dmg: [7, 10], cooldown: 2, desc: 'Repair an ally (or yourself) for 7–10.' },
    ],
  },
};

export const ENEMY_CLASSES = {
  wolf: {
    key: 'wolf', name: 'Ash Wolf', short: 'WOLF', hp: 16, move: 6, initiative: 18,
    color: '#8d6e63', accent: '#ff7043', silhouette: 'quadruped-wolf', pack: true,
    blurb: 'Fast. +2 damage beside another wolf.',
    abilities: [
      { id: 'bite', name: 'Ash Bite', icon: '⚔', kind: 'melee', minRange: 1, maxRange: 1, hit: 88, dmg: [5, 8], cooldown: 0, desc: 'Snapping jaws.' },
      { id: 'lunge', name: 'Lunge', icon: '➤', kind: 'melee', minRange: 1, maxRange: 1, hit: 80, dmg: [8, 11], cooldown: 2, desc: 'A committed pounce.' },
    ],
  },
  hollow: {
    key: 'hollow', name: 'Hollow Archer', short: 'HOLLOW', hp: 18, move: 4, initiative: 14,
    color: '#5e548e', accent: '#cfc7ff', silhouette: 'tattered-hood-bow',
    blurb: 'Keeps its distance. Loves forest cover.',
    abilities: [
      { id: 'hshot', name: 'Hollow Shot', icon: '➶', kind: 'ranged', minRange: 2, maxRange: 4, hit: 82, dmg: [5, 8], cooldown: 0, bow: true, desc: 'A whispering arrow.' },
      { id: 'hpin', name: 'Grave Pin', icon: '⌖', kind: 'ranged', minRange: 2, maxRange: 4, hit: 78, dmg: [3, 5], cooldown: 2, bow: true, slow: 2, desc: 'Pins a Warden in place.' },
    ],
  },
  brute: {
    key: 'brute', name: 'Cinder Brute', short: 'BRUTE', hp: 40, move: 3, initiative: 8,
    color: '#9c3d2e', accent: '#ffb703', silhouette: 'huge-shoulders-club',
    blurb: 'Slow mountain. Its slam shakes 3×3.',
    abilities: [
      { id: 'club', name: 'Cinder Club', icon: '⚔', kind: 'melee', minRange: 1, maxRange: 1, hit: 82, dmg: [9, 13], cooldown: 0, desc: 'Enormous club.' },
      { id: 'slam', name: 'Ground Slam', icon: '✹', kind: 'aoe-self', minRange: 0, maxRange: 0, hit: 85, dmg: [6, 9], cooldown: 3, radius: 1, desc: 'Slams every adjacent foe.' },
    ],
  },
  wraith: {
    key: 'wraith', name: 'Mire Wraith', short: 'WRAITH', hp: 20, move: 5, initiative: 17,
    color: '#2a9d8f', accent: '#c8fff4', silhouette: 'floating-cloak',
    blurb: 'Phases through the mire. Hard to pin down.',
    abilities: [
      { id: 'chill', name: 'Mire Chill', icon: '❄', kind: 'ranged', minRange: 1, maxRange: 3, hit: 86, dmg: [5, 8], cooldown: 0, slow: 1, desc: 'Freezing touch at range.' },
      { id: 'phase', name: 'Phase Step', icon: '◐', kind: 'self', minRange: 0, maxRange: 0, hit: 100, dmg: [0, 0], cooldown: 3, desc: 'Teleports beside the weakest Warden.' },
    ],
  },
  boss: {
    key: 'boss', name: 'Ember Warden', short: 'EMBER WARDEN', hp: 64, move: 3, initiative: 11, boss: true,
    color: '#7f1d2d', accent: '#ffcf3f', silhouette: 'horned-giant-flame-sword',
    blurb: 'Guardian of the Vale Gate. Enrages below half health.',
    abilities: [
      { id: 'flamesword', name: 'Flame Sword', icon: '⚔', kind: 'melee', minRange: 1, maxRange: 1, hit: 88, dmg: [11, 15], cooldown: 0, fire: true, desc: 'A sword of living ember.' },
      { id: 'eruption', name: 'Eruption', icon: '✹', kind: 'aoe', minRange: 1, maxRange: 4, hit: 82, dmg: [8, 12], cooldown: 3, radius: 1, ignite: true, desc: 'The ground itself erupts, 3×3.' },
      { id: 'summon', name: 'Call Ash Wolves', icon: '♞', kind: 'self', minRange: 0, maxRange: 0, hit: 100, dmg: [0, 0], cooldown: 4, desc: 'Phase 2: calls two Ash Wolves.' },
    ],
  },
};
export const ALL_CLASSES = { ...PLAYER_CLASSES, ...ENEMY_CLASSES };
export const SQUAD_ORDER = ['knight', 'archer', 'pyro', 'storm', 'engineer'];
export const SQUAD_NAMES = { knight: 'Ser Branna', archer: 'Wren', pyro: 'Iskra', storm: 'Tomas', engineer: 'Pell' };
