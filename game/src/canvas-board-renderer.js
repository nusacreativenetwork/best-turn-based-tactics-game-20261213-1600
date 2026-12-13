// canvas-board-renderer.js — board, terrain, overlays, units, effects.
import { BOARD_W, BOARD_H, tileKey } from './grid-and-terrain.js';
import { hashTile } from './seeded-random.js';
import { drawUnit } from './unit-art-silhouettes.js';

export const VIEW_W = 1280, VIEW_H = 720;
export const BOARD_X = 26, BOARD_Y = 98, TILE = 62;
export const BOARD_PX_W = BOARD_W * TILE, BOARD_PX_H = BOARD_H * TILE;
export const PANEL_X = 790, PANEL_W = 464;
export const tileCenter = (x, y) => ({ x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 });
export function pixelToTile(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE), y = Math.floor((py - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H ? { x, y } : null;
}

export function drawBackdrop(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#241a33'); grad.addColorStop(0.55, '#1a1426'); grad.addColorStop(1, '#120e1c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // drifting embers
  for (let i = 0; i < 42; i++) {
    const ex = (hashTile(i, 3) * VIEW_W + time * (6 + hashTile(i, 4) * 14)) % VIEW_W;
    const ey = (hashTile(i, 5) * VIEW_H - time * 9) % VIEW_H;
    ctx.beginPath(); ctx.arc(ex, ey < 0 ? ey + VIEW_H : ey, 1.4 + hashTile(i, 6) * 1.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,${140 + Math.floor(hashTile(i, 7) * 80)},60,${0.25 + hashTile(i, 8) * 0.4})`; ctx.fill();
  }
}

function drawTerrainTile(ctx, battle, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const terrain = battle.tiles[y][x];
  const v = hashTile(x, y, 11);
  const bases = {
    plain: ['#8f9a6b', '#86925f', '#98a273'], forest: ['#4d6b45', '#46633e', '#55734c'],
    hill: ['#b09a68', '#a8905e', '#baa271'], water: ['#3d7ea6', '#37759c', '#4488b2'],
    ruins: ['#7d7a72', '#73706a', '#87837a'], vent: ['#5a4038', '#53403a', '#63463c'],
    gate: ['#9a8f7a', '#91856f', '#a39883'],
  };
  ctx.fillStyle = bases[terrain][Math.floor(v * 3) % 3];
  ctx.fillRect(px, py, TILE, TILE);
  // speckles / grass tufts
  for (let i = 0; i < 5; i++) {
    const sx = px + 6 + hashTile(x, y, 20 + i) * (TILE - 12), sy = py + 6 + hashTile(x, y, 30 + i) * (TILE - 12);
    ctx.fillStyle = terrain === 'water' ? 'rgba(255,255,255,0.25)' : 'rgba(40,36,24,0.18)';
    ctx.fillRect(sx, sy, 3, 2);
  }
  if (terrain === 'forest') drawCharwood(ctx, px, py, x, y);
  else if (terrain === 'hill') drawEmberRise(ctx, px, py);
  else if (terrain === 'water') drawMirewater(ctx, px, py, x, y, time);
  else if (terrain === 'ruins') drawRuin(ctx, px, py, x, y);
  else if (terrain === 'vent') drawVent(ctx, px, py, time);
  else if (terrain === 'gate') drawGateStones(ctx, px, py);
  // oil / fire overlay
  const overlay = battle.overlays[tileKey(x, y)];
  if (overlay?.oil) {
    ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE / 2 + 6, 26, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(38,26,58,0.82)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + TILE / 2 - 8, py + TILE / 2, 12, 5, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(150,110,255,0.45)'; ctx.fill();
    ctx.fillStyle = '#d9c8ff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('OIL', px + TILE / 2, py + TILE - 5);
  }
  if (overlay?.fire > 0) drawFlames(ctx, px, py, x, y, time);
  ctx.strokeStyle = 'rgba(28,20,28,0.4)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}
function drawCharwood(ctx, px, py, x, y) {
  for (const [ox, oy, s] of [[16, 40, 1], [42, 34, 1.25], [30, 48, 0.8]]) {
    const sway = hashTile(x, y, ox) * 3;
    ctx.fillStyle = '#3a2a1e'; ctx.fillRect(px + ox - 2.5, py + oy - 12 * s, 5, 14 * s);
    for (let layer = 0; layer < 3; layer++) {
      const w = (22 - layer * 5) * s, top = py + oy - (16 + layer * 10) * s;
      ctx.beginPath();
      ctx.moveTo(px + ox - w / 2 + sway, top + 14 * s);
      ctx.lineTo(px + ox + sway, top);
      ctx.lineTo(px + ox + w / 2 + sway, top + 14 * s);
      ctx.closePath();
      ctx.fillStyle = ['#2e5233', '#38663f', '#42784a'][layer]; ctx.fill();
      ctx.strokeStyle = 'rgba(16,32,20,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(233,245,219,0.9)'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('COVER', px + TILE - 4, py + 13);
}
function drawEmberRise(ctx, px, py) {
  ctx.fillStyle = 'rgba(90,66,34,0.55)';
  ctx.beginPath(); ctx.moveTo(px + 4, py + TILE - 8); ctx.lineTo(px + TILE / 2, py + 14); ctx.lineTo(px + TILE - 4, py + TILE - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9b183';
  ctx.beginPath(); ctx.moveTo(px + 14, py + TILE - 12); ctx.lineTo(px + TILE / 2, py + 20); ctx.lineTo(px + TILE - 14, py + TILE - 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,66,34,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px + 20, py + 40); ctx.lineTo(px + TILE - 20, py + 40); ctx.stroke();
  ctx.fillStyle = '#5a4222'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('▲ HIGH', px + TILE / 2, py + 14);
}
function drawMirewater(ctx, px, py, x, y, time) {
  ctx.strokeStyle = 'rgba(200,240,255,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const wy = py + 16 + i * 16, off = Math.sin(time * 2 + x + i * 2) * 3;
    ctx.beginPath();
    ctx.moveTo(px + 8 + off, wy); ctx.quadraticCurveTo(px + 20 + off, wy - 5, px + 32 + off, wy);
    ctx.quadraticCurveTo(px + 42 + off, wy + 5, px + 54 + off, wy); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,248,255,0.95)'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('WET', px + TILE / 2, py + TILE - 5);
}
function drawRuin(ctx, px, py, x, y) {
  ctx.fillStyle = 'rgba(30,28,30,0.35)'; ctx.fillRect(px + 4, py + TILE - 12, TILE - 8, 7);
  const blocks = [[6, 26, 22, 30], [26, 14, 20, 42], [44, 32, 14, 24]];
  for (const [ox, oy, w, h] of blocks) {
    ctx.fillStyle = '#8d897e'; ctx.fillRect(px + ox, py + oy, w, h);
    ctx.fillStyle = '#a8a396'; ctx.fillRect(px + ox, py + oy, w, 5);
    ctx.strokeStyle = 'rgba(40,38,36,0.7)'; ctx.lineWidth = 1.6; ctx.strokeRect(px + ox, py + oy, w, h);
  }
  ctx.strokeStyle = 'rgba(50,48,44,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(px + 32, py + 18); ctx.lineTo(px + 38, py + 34); ctx.lineTo(px + 33, py + 48); ctx.stroke();
  if (hashTile(x, y, 9) > 0.4) { ctx.fillStyle = '#5f7a4a'; ctx.beginPath(); ctx.arc(px + 14, py + 24, 6, 0, Math.PI * 2); ctx.fill(); }
}
function drawVent(ctx, px, py, time) {
  ctx.strokeStyle = '#ff8500'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.shadowColor = '#ff6d00'; ctx.shadowBlur = 8 + Math.sin(time * 6) * 3;
  ctx.beginPath();
  ctx.moveTo(px + 10, py + 46); ctx.lineTo(px + 24, py + 34); ctx.lineTo(px + 32, py + 42); ctx.lineTo(px + 46, py + 26);
  ctx.moveTo(px + 24, py + 34); ctx.lineTo(px + 20, py + 20);
  ctx.stroke(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('VENT', px + TILE / 2, py + TILE - 5);
}
function drawGateStones(ctx, px, py) {
  ctx.fillStyle = '#b3a78d'; ctx.fillRect(px + 8, py + 12, 12, 42); ctx.fillRect(px + TILE - 20, py + 12, 12, 42);
  ctx.fillRect(px + 4, py + 6, TILE - 8, 10);
  ctx.strokeStyle = 'rgba(70,60,44,0.8)'; ctx.lineWidth = 1.8;
  ctx.strokeRect(px + 8, py + 12, 12, 42); ctx.strokeRect(px + TILE - 20, py + 12, 12, 42);
  ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.arc(px + TILE / 2, py + 11, 4, 0, Math.PI * 2); ctx.fill();
}
export function drawFlames(ctx, px, py, x, y, time) {
  for (let i = 0; i < 4; i++) {
    const fx = px + 12 + i * 13, base = py + TILE - 6;
    const h = 22 + Math.sin(time * 10 + x * 3 + i * 1.7) * 7 + hashTile(x, y, i) * 8;
    ctx.beginPath();
    ctx.moveTo(fx - 8, base); ctx.quadraticCurveTo(fx - 3, base - h * 0.6, fx, base - h);
    ctx.quadraticCurveTo(fx + 4, base - h * 0.55, fx + 8, base); ctx.closePath();
    ctx.fillStyle = i % 2 ? 'rgba(255,109,0,0.88)' : 'rgba(255,150,20,0.9)'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 4, base); ctx.quadraticCurveTo(fx, base - h * 0.55, fx + 1, base - h * 0.72);
    ctx.quadraticCurveTo(fx + 4, base - h * 0.4, fx + 4, base); ctx.closePath();
    ctx.fillStyle = 'rgba(255,228,94,0.95)'; ctx.fill();
  }
}

export function drawBoardScene(ctx, battle, view, time) {
  // frame
  ctx.save();
  if (battle.shake > 0) ctx.translate((Math.random() - 0.5) * battle.shake, (Math.random() - 0.5) * battle.shake);
  ctx.fillStyle = '#2c2138'; roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_PX_W + 16, BOARD_PX_H + 16, 12); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2.5; roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_PX_W + 16, BOARD_PX_H + 16, 12); ctx.stroke();
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) drawTerrainTile(ctx, battle, x, y, time);

  const active = view.active;
  // move range: translucent cyan fill (never hides the board)
  if (view.moveRange && active && !view.animating) {
    for (const node of view.moveRange.values()) {
      if (node.x === active.x && node.y === active.y) continue;
      const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(64,196,255,0.25)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(170,235,255,0.8)'; ctx.lineWidth = 1.6; ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
      ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(230,250,255,0.75)'; ctx.fill();
    }
  }
  // attack range: red OUTLINE only
  if (view.attackTiles && active && !active.acted && !view.animating) {
    for (const t of view.attackTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.strokeStyle = 'rgba(255,72,72,0.92)'; ctx.lineWidth = 3;
      ctx.strokeRect(px + 4.5, py + 4.5, TILE - 9, TILE - 9);
    }
  }
  // AoE preview footprint
  if (view.aoeTiles) {
    for (const t of view.aoeTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = 'rgba(255,120,40,0.42)'; ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 3; ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }
  // path preview
  if (view.pathPreview?.length > 1) {
    ctx.beginPath();
    view.pathPreview.forEach((p, i) => {
      const c = tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.stroke();
    ctx.setLineDash([]);
    const end = view.pathPreview[view.pathPreview.length - 1], c = tileCenter(end.x, end.y);
    ctx.beginPath(); ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.strokeStyle = '#5a4222'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(view.pathCost ?? ''), c.x, c.y + 4.5);
  }
  // hover tile brackets
  if (view.hover) {
    const px = BOARD_X + view.hover.x * TILE, py = BOARD_Y + view.hover.y * TILE;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    for (const [cx, cy, dx, dy] of [[px + 3, py + 3, 1, 1], [px + TILE - 3, py + 3, -1, 1], [px + 3, py + TILE - 3, 1, -1], [px + TILE - 3, py + TILE - 3, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * 13, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * 13); ctx.stroke();
    }
  }
  // units sorted by row for overlap sanity
  const units = [...battle.units].filter(u => u.hp > 0).sort((a, b) => a.py - b.py);
  for (const unit of units) drawUnitOnBoard(ctx, battle, unit, view, time);
  // particles + projectiles
  for (const p of battle.fx) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); ctx.fill(); ctx.globalAlpha = 1;
  }
  for (const proj of view.projectiles || []) {
    ctx.strokeStyle = proj.color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(proj.x - proj.vx * 0.03, proj.y - proj.vy * 0.03); ctx.lineTo(proj.x, proj.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(proj.x, proj.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = proj.color; ctx.fill();
  }
  // floating combat text
  ctx.textAlign = 'center';
  for (const f of battle.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.size || 21}px Georgia, serif`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,16,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function drawUnitOnBoard(ctx, battle, unit, view, time) {
  const cx = BOARD_X + unit.px * TILE + TILE / 2;
  const groundY = BOARD_Y + unit.py * TILE + TILE - 7;
  const isActive = view.active?.id === unit.id;
  // team ring
  ctx.beginPath(); ctx.ellipse(cx, groundY + 2, unit.boss ? 34 : 24, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? 'rgba(46,196,182,0.35)' : 'rgba(230,57,70,0.35)'; ctx.fill();
  ctx.strokeStyle = isActive ? '#ffd166' : unit.side === 'player' ? '#2ec4b6' : '#e63946';
  ctx.lineWidth = isActive ? 4 : 2.4; ctx.stroke();
  if (isActive) { // bouncing marker
    const my = groundY - (unit.boss ? 118 : 82) + Math.sin(time * 5) * 4;
    ctx.beginPath(); ctx.moveTo(cx - 10, my); ctx.lineTo(cx + 10, my); ctx.lineTo(cx, my + 13); ctx.closePath();
    ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.strokeStyle = '#5a4222'; ctx.lineWidth = 2; ctx.stroke();
  }
  drawUnit(ctx, unit, cx, groundY, TILE, time);
  // HP bar + number
  const bw = unit.boss ? 74 : 50, bx = cx - bw / 2, by = groundY + 6;
  ctx.fillStyle = 'rgba(18,12,20,0.85)'; roundRect(ctx, bx - 2, by - 2, bw + 4, 13, 4); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#57cc5e' : frac > 0.25 ? '#ffb703' : '#ef476f';
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 9, 3); ctx.fill(); }
  if (unit.shield > 0) { ctx.fillStyle = '#8cd8ff'; ctx.fillRect(bx, by, Math.min(bw, unit.shield * 3), 3.5); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10.5px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}/${unit.maxHp}`, cx, by + 8.5);
  // status pips
  const statuses = [];
  if (unit.wet > 0 || battle.tiles[unit.y][unit.x] === 'water') statuses.push(['WET', '#4cc9f0']);
  if (unit.burning > 0) statuses.push(['BURN', '#ff8500']);
  if (unit.slow > 0) statuses.push(['SLOW', '#cfc7ff']);
  statuses.forEach(([label, color], i) => {
    const sx = cx - 26 + i * 30, sy = groundY - (unit.boss ? 104 : 72);
    ctx.fillStyle = 'rgba(18,12,24,0.88)'; roundRect(ctx, sx - 14, sy - 9, 28, 14, 4); ctx.fill();
    ctx.fillStyle = color; ctx.font = 'bold 9px Georgia, serif'; ctx.fillText(label, sx, sy + 2);
  });
  // enemy intent pill
  if (unit.side === 'enemy' && unit.intent) {
    const label = `${unit.intent.icon} ${unit.intent.text}`;
    ctx.font = 'bold 11px Georgia, serif';
    const w = ctx.measureText(label).width + 16;
    const ix = Math.max(BOARD_X + w / 2, Math.min(BOARD_X + BOARD_PX_W - w / 2, cx));
    const iy = groundY - (unit.boss ? 128 : 92);
    ctx.fillStyle = 'rgba(64,16,26,0.92)'; roundRect(ctx, ix - w / 2, iy - 11, w, 20, 9); ctx.fill();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1.6; roundRect(ctx, ix - w / 2, iy - 11, w, 20, 9); ctx.stroke();
    ctx.fillStyle = '#ffe3e3'; ctx.fillText(label, ix, iy + 3.5);
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
