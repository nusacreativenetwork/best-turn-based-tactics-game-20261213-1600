// grid-and-terrain.js — the 12x9 board, terrain rules, and tile queries.
export const BOARD_W = 12;
export const BOARD_H = 9;

export const TERRAIN = {
  plain:  { key: 'plain',  name: 'Ashen Plain',  moveCost: 1, cover: 0,  height: 0, blocksLos: false, passable: true,  glyph: '·', blurb: 'Open ground. No cover.' },
  forest: { key: 'forest', name: 'Charwood',     moveCost: 2, cover: 20, height: 0, blocksLos: false, passable: true,  glyph: '♣', blurb: 'Cover: −20% to be hit by ranged attacks. Slow to cross.' },
  hill:   { key: 'hill',   name: 'Ember Rise',   moveCost: 2, cover: 0,  height: 1, blocksLos: false, passable: true,  glyph: '▲', blurb: 'High ground: +10% hit, +2 damage, +1 bow range.' },
  water:  { key: 'water',  name: 'Mirewater',    moveCost: 2, cover: 0,  height: 0, blocksLos: false, passable: true,  glyph: '~', blurb: 'Soaks units WET: lightning chains harder. Slow.' },
  ruins:  { key: 'ruins',  name: 'Fallen Ruin',  moveCost: 99, cover: 30, height: 0, blocksLos: true, passable: false, glyph: '▦', blurb: 'Impassable. Blocks movement and line of sight.' },
  vent:   { key: 'vent',   name: 'Ember Vent',   moveCost: 1, cover: 0,  height: 0, blocksLos: false, passable: true,  glyph: '✹', blurb: 'Hazard: 4 fire damage when a unit starts its turn here.' },
  gate:   { key: 'gate',   name: 'Vale Gate',    moveCost: 1, cover: 10, height: 0, blocksLos: false, passable: true,  glyph: '⌂', blurb: 'The old gate stones. Light cover.' },
};
const LEGEND = { '.': 'plain', f: 'forest', h: 'hill', w: 'water', r: 'ruins', v: 'vent', g: 'gate' };

export function parseTerrainMap(rows) {
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) {
    const row = [];
    for (let x = 0; x < BOARD_W; x++) row.push(LEGEND[rows[y][x]] || 'plain');
    tiles.push(row);
  }
  return tiles;
}
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;
export const tileKey = (x, y) => `${x},${y}`;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const chebyshev = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
export function terrainAt(battle, x, y) { return inBounds(x, y) ? TERRAIN[battle.tiles[y][x]] : TERRAIN.ruins; }
export function unitAt(battle, x, y) { return battle.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null; }
export function livingUnits(battle, side) { return battle.units.filter(u => u.hp > 0 && (!side || u.side === side)); }
export function neighbors4(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => inBounds(a, b)); }
export function tilesInRadius(cx, cy, radius) {
  const out = [];
  for (let y = cy - radius; y <= cy + radius; y++) for (let x = cx - radius; x <= cx + radius; x++)
    if (inBounds(x, y) && manhattan(cx, cy, x, y) <= radius) out.push({ x, y });
  return out;
}
export function describeTile(battle, x, y) {
  const t = terrainAt(battle, x, y);
  const overlay = battle.overlays[tileKey(x, y)];
  const extra = overlay?.fire > 0 ? ' Burning!' : overlay?.oil ? ' Slick with oil — fire will ignite it.' : '';
  return { name: t.name, blurb: t.blurb + extra };
}
