// hud-turn-order-bar.js — turn order bar, forecast panel, ability buttons,
// title / campaign / upgrade / end screens. Registers clickable buttons.
import { BOARD_X, BOARD_Y, BOARD_PX_W, PANEL_X, PANEL_W, VIEW_W, VIEW_H, roundRect } from './canvas-board-renderer.js';
import { drawUnit, classIconGlyph } from './unit-art-silhouettes.js';
import { upcomingOrder } from './turn-order-initiative.js';
import { MISSIONS } from './campaign-missions.js';

const GOLD = '#ffd166', INK = '#f5eedd', MUTED = '#c9bdd8';
export function panelBox(ctx, x, y, w, h, fill = 'rgba(34,26,48,0.94)') {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.75)'; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}
function text(ctx, str, x, y, size = 16, color = INK, align = 'left', bold = true) {
  ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.fillText(str, x, y);
}
function wrapText(ctx, str, x, y, maxW, size, color, lineH = size + 5) {
  ctx.font = `${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = str.split(' '); let line = '', cy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) { ctx.fillText(line, x, cy); cy += lineH; line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}
export function drawButton(ctx, view, id, x, y, w, h, label, opts = {}) {
  const hovered = view.mouse && view.mouse.x >= x && view.mouse.x <= x + w && view.mouse.y >= y && view.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? '#3a3348' : opts.primary ? (hovered ? '#e0a83c' : '#c9922e') : hovered ? '#4a3a66' : '#382c50';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.selected ? GOLD : 'rgba(201,162,75,0.7)'; ctx.lineWidth = opts.selected ? 3.5 : 2;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 18) * 0.36, opts.size || 18, opts.disabled ? '#8d84a3' : opts.primary ? '#2c1e08' : INK, 'center');
  if (!opts.disabled) view.buttons.push({ id, x, y, w, h });
}

export function drawTopBar(ctx, battle, view, time) {
  panelBox(ctx, 18, 12, VIEW_W - 36, 72);
  text(ctx, 'EMBERFALL', 34, 42, 23, GOLD);
  text(ctx, 'T A C T I C S', 34, 68, 15, MUTED);
  text(ctx, `ROUND ${battle.round}`, 196, 44, 21, INK);
  text(ctx, battle.mission.short, 196, 68, 12.5, MUTED);
  // turn order chips
  text(ctx, 'TURN ORDER ▸', 316, 32, 13, GOLD);
  const order = upcomingOrder(battle, 12);
  order.forEach((unit, i) => {
    const cx = 316 + i * 56, cy = 38;
    const isActive = i === 0;
    ctx.fillStyle = isActive ? '#5a4517' : '#2a213e';
    roundRect(ctx, cx, cy, 50, 42, 8); ctx.fill();
    ctx.strokeStyle = isActive ? GOLD : unit.side === 'player' ? '#2ec4b6' : '#e63946';
    ctx.lineWidth = isActive ? 3.5 : 2; roundRect(ctx, cx, cy, 50, 42, 8); ctx.stroke();
    ctx.save(); ctx.beginPath(); roundRect(ctx, cx, cy, 50, 42, 8); ctx.clip();
    drawUnit(ctx, { ...unit, flash: 0, shield: 0, overwatch: false }, cx + 25, cy + 40, unit.boss ? 29 : unit.cls === 'brute' ? 35 : 44, time);
    ctx.restore();
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = '#171126'; ctx.fillRect(cx + 4, cy + 36, 42, 4);
    ctx.fillStyle = frac > 0.4 ? '#57cc5e' : '#ef476f'; ctx.fillRect(cx + 4, cy + 36, 42 * frac, 4);
    if (isActive) text(ctx, '▼', cx + 25, cy - 4, 14, GOLD, 'center');
  });
  // objective pill (right, below chips if crowded -> top right corner)
  const obj = `◎ ${battle.mission.objective}`;
  ctx.font = 'bold 14.5px Georgia, serif';
  const w = Math.min(430, ctx.measureText(obj).width + 28);
  // place objective in side panel header instead when chips fill width
  view.objectiveText = obj; view.objectiveWidth = w;
}

export function drawSidePanel(ctx, battle, view, time) {
  const x = PANEL_X, y = BOARD_Y, w = PANEL_W;
  panelBox(ctx, x, y, w, 558);
  // objective banner
  ctx.fillStyle = '#4a1630'; roundRect(ctx, x + 12, y + 10, w - 24, 34, 8); ctx.fill();
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1.6; roundRect(ctx, x + 12, y + 10, w - 24, 34, 8); ctx.stroke();
  text(ctx, view.objectiveText || battle.mission.objective, x + w / 2, y + 33, 15.5, '#ffe3e3', 'center');
  const active = view.active;
  if (!active) return;
  // active unit card
  const cy = y + 54;
  ctx.fillStyle = active.side === 'player' ? '#1d3a3a' : '#3d1d28';
  roundRect(ctx, x + 12, cy, 104, 104, 10); ctx.fill();
  ctx.strokeStyle = active.side === 'player' ? '#2ec4b6' : '#e63946'; ctx.lineWidth = 2.5;
  roundRect(ctx, x + 12, cy, 104, 104, 10); ctx.stroke();
  ctx.save(); ctx.beginPath(); roundRect(ctx, x + 12, cy, 104, 104, 10); ctx.clip();
  drawUnit(ctx, { ...active, flash: 0 }, x + 64, cy + 100, 92, time);
  ctx.restore();
  text(ctx, active.side === 'player' ? `${active.name}` : active.className, x + 130, cy + 30, 26, INK);
  text(ctx, active.side === 'player' ? active.className : 'Ashen Vale foe', x + 130, cy + 54, 16, MUTED);
  // HP bar
  ctx.fillStyle = '#171126'; roundRect(ctx, x + 130, cy + 64, 300, 20, 5); ctx.fill();
  const frac = Math.max(0, active.hp / active.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#57cc5e' : frac > 0.25 ? '#ffb703' : '#ef476f';
  if (frac > 0) { roundRect(ctx, x + 130, cy + 64, 300 * frac, 20, 5); ctx.fill(); }
  text(ctx, `HP ${active.hp} / ${active.maxHp}${active.shield ? `  ⛨${active.shield}` : ''}`, x + 280, cy + 79, 15, '#fff', 'center');
  // move + action pips
  text(ctx, 'MOVE', x + 130, cy + 104, 14, MUTED);
  for (let i = 0; i < active.move; i++) {
    ctx.beginPath(); ctx.arc(x + 186 + i * 20, cy + 99, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = i < active.moveLeft ? '#4cc9f0' : '#3a3348'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  text(ctx, active.acted ? 'ACTION SPENT' : 'ACTION READY', x + w - 24, cy + 104, 14, active.acted ? '#8d84a3' : GOLD, 'right');

  // abilities
  const ay = cy + 118;
  text(ctx, active.side === 'player' ? 'ABILITIES  (keys 1–4)' : 'FOE ABILITIES', x + 16, ay + 4, 14, GOLD);
  const abilities = [...active.abilities];
  if (active.side === 'player') abilities.push({ id: 'overwatch', name: 'Overwatch', icon: '◎', kind: 'self', minRange: 0, maxRange: 0, dmg: [0, 0], cooldown: 0, desc: 'Shoot the first foe that moves in range.' });
  abilities.slice(0, 4).forEach((ability, i) => {
    const bx = x + 12 + (i % 2) * 224, by = ay + 14 + Math.floor(i / 2) * 72;
    const cd = active.cooldowns[ability.id] || 0;
    const disabled = active.side !== 'player' || active.acted || cd > 0 || view.animating;
    const selected = view.selectedAbility === i && active.side === 'player';
    ctx.fillStyle = disabled ? '#2c253e' : selected ? '#5a4517' : '#3a2d56';
    roundRect(ctx, bx, by, 216, 64, 10); ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(201,162,75,0.55)'; ctx.lineWidth = selected ? 3.5 : 1.8;
    roundRect(ctx, bx, by, 216, 64, 10); ctx.stroke();
    text(ctx, ability.icon, bx + 24, by + 42, 30, disabled ? '#8d84a3' : GOLD, 'center');
    text(ctx, ability.name, bx + 46, by + 27, 17.5, disabled ? '#9a92b0' : INK);
    const rangeLabel = ability.kind === 'self' ? 'self' : ability.maxRange === 0 ? '—' : `rng ${ability.minRange}–${ability.maxRange}`;
    const dmgLabel = ability.dmg[1] > 0 ? ` · ${ability.dmg[0]}–${ability.dmg[1]} dmg` : '';
    text(ctx, cd > 0 ? `cooldown ${cd}` : `${rangeLabel}${dmgLabel}`, bx + 46, by + 50, 14, MUTED);
    text(ctx, String(i + 1), bx + 200, by + 22, 14, MUTED, 'center');
    if (!disabled) view.buttons.push({ id: `ability-${i}`, x: bx, y: by, w: 216, h: 64 });
  });

  // forecast / info area
  const fy = ay + 166;
  if (view.forecast) drawForecastPanel(ctx, x + 12, fy, w - 24, 168, view.forecast);
  else if (view.aoeForecast) drawAoeForecastPanel(ctx, x + 12, fy, w - 24, 168, view.aoeForecast);
  else drawInfoPanel(ctx, battle, view, x + 12, fy, w - 24, 168);
  // battle log
  const ly = fy + 192;
  battle.log.slice(0, 2).forEach((line, i) => {
    text(ctx, `• ${line}`, x + 16, ly + i * 19, 13.5, i === 0 ? INK : MUTED, 'left', false);
  });
}
function drawForecastPanel(ctx, x, y, w, h, f) {
  ctx.fillStyle = '#241a38'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, 'DAMAGE FORECAST', x + 16, y + 28, 16, GOLD);
  text(ctx, `${f.attacker.short} → ${f.defender.short}`, x + w - 16, y + 28, 16, INK, 'right');
  text(ctx, `${f.ability.icon} ${f.ability.name}`, x + 16, y + 54, 18, INK);
  // big hit chance
  text(ctx, `${f.forecast.hit}%`, x + 92, y + 106, 54, f.forecast.hit >= 75 ? '#57cc5e' : f.forecast.hit >= 50 ? '#ffb703' : '#ef476f', 'center');
  text(ctx, 'TO HIT', x + 92, y + 128, 13, MUTED, 'center');
  text(ctx, `${f.forecast.dmgLo}–${f.forecast.dmgHi} DMG`, x + 92, y + 156, 24, INK, 'center');
  // breakdown lines
  let ly = y + 78;
  for (const line of f.forecast.lines) {
    text(ctx, line.label, x + 178, ly, 15.5, MUTED, 'left', false);
    text(ctx, line.value > 0 ? `+${line.value}%` : `${line.value}%`, x + w - 18, ly, 15.5, line.value < 0 ? '#ef8fa5' : '#9be15d', 'right');
    ly += 19;
  }
  if (f.forecast.dmgNotes.length) { text(ctx, `✦ ${f.forecast.dmgNotes.join(' · ')}`, x + 178, ly + 2, 14.5, '#ffd166'); ly += 24; }
  if (f.forecast.lethal) text(ctx, '☠ LETHAL — guaranteed kill', x + 178, ly + 2, 16, '#ef476f');
  else if (f.forecast.maybeLethal) text(ctx, '☠ Possible kill', x + 178, ly + 2, 16, '#ffb703');
  else if (f.forecast.counter) text(ctx, `⚠ Counter: ${f.forecast.counter.name} ${f.forecast.counter.dmg[0]}–${f.forecast.counter.dmg[1]}`, x + 178, ly + 2, 15, '#ffb703');
  else text(ctx, 'No counterattack', x + 178, ly + 2, 15, '#9be15d');
}
function drawAoeForecastPanel(ctx, x, y, w, h, f) {
  ctx.fillStyle = '#33200f'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#ff8500'; ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, `${f.ability.icon} ${f.ability.name.toUpperCase()} — AREA FORECAST`, x + 16, y + 30, 17, '#ffb703');
  let ly = y + 62;
  if (!f.targets.length) text(ctx, 'No foes in the blast — click to ignite the ground.', x + 16, ly, 16, INK, 'left', false);
  for (const t of f.targets.slice(0, 4)) {
    text(ctx, `${t.defender.short}  HP ${t.defender.hp}`, x + 16, ly, 16.5, INK);
    text(ctx, `${t.forecast.hit}% · ${t.forecast.dmgLo}–${t.forecast.dmgHi} dmg${t.forecast.maybeLethal ? ' ☠' : ''}`, x + w - 16, ly, 16.5, '#ffd166', 'right');
    ly += 27;
  }
  if (f.ignitesOil) text(ctx, '✹ OIL SLICK WILL IGNITE — fire spreads!', x + 16, ly + 6, 17, '#ff8500');
  else if (f.oilCoat) text(ctx, '◍ Coats the ground in oil — ignite it next!', x + 16, ly + 6, 16, '#d9c8ff');
  else text(ctx, 'Click the highlighted area to unleash it.', x + 16, ly + 6, 15, MUTED, 'left', false);
}
function drawInfoPanel(ctx, battle, view, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,18,38,0.85)'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.4)'; ctx.lineWidth = 1.6; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  if (view.hoverInfo) {
    text(ctx, view.hoverInfo.title, x + 16, y + 30, 19, GOLD);
    wrapText(ctx, view.hoverInfo.body, x + 16, y + 58, w - 32, 15.5, INK);
  } else {
    text(ctx, 'ELEMENTAL COMBOS', x + 16, y + 30, 16, GOLD);
    const lines = [
      ['◍ OIL + ✺ FIRE', 'slick ignites, fire spreads', '#d9c8ff'],
      ['ϟ LIGHTNING + WET', 'chains farther, +3 damage', '#aef1ff'],
      ['≋ SHOVE', 'push foes into fire / water / vents', '#ffd166'],
      ['▲ HILL · ♣ FOREST', '+hit & damage · −20% to be hit', '#9be15d'],
    ];
    lines.forEach(([a, b, color], i) => {
      text(ctx, a, x + 16, y + 60 + i * 29, 16, color);
      text(ctx, b, x + w - 16, y + 60 + i * 29, 14.5, MUTED, 'right', false);
    });
  }
}
export function drawBottomBar(ctx, battle, view) {
  panelBox(ctx, 18, 668, VIEW_W - 36, 42);
  const active = view.active;
  const hint = battle.over ? 'Battle decided.'
    : active?.side === 'enemy' ? `${active.className} is acting…`
    : view.selectedAbility != null && !active.acted ? 'Click a red-outlined tile / foe to strike · Esc cancels'
    : 'Click a blue tile to move · 1–4 abilities · Tab next unit · Space end turn · H help · M mute';
  text(ctx, hint, 36, 695, 16.5, INK, 'left', false);
  drawButton(ctx, view, 'help', 920, 674, 96, 30, 'HELP (H)', { size: 14 });
  drawButton(ctx, view, 'mute', 1026, 674, 96, 30, view.muted ? 'UNMUTE' : 'MUTE (M)', { size: 14 });
  drawButton(ctx, view, 'end-turn', 1132, 674, 118, 30, 'END TURN ▸', { size: 15, primary: true, disabled: active?.side !== 'player' || view.animating || !!battle.over });
}
export function drawBossBar(ctx, battle) {
  const boss = battle.units.find(u => u.boss && u.hp > 0);
  if (!boss) return;
  const x = BOARD_X + 90, y = BOARD_Y + 10, w = BOARD_PX_W - 180;
  ctx.fillStyle = 'rgba(30,8,16,0.92)'; roundRect(ctx, x, y, w, 40, 9); ctx.fill();
  ctx.strokeStyle = '#ff8500'; ctx.lineWidth = 2.4; roundRect(ctx, x, y, w, 40, 9); ctx.stroke();
  text(ctx, `♜ EMBER WARDEN${boss.enraged ? ' — ENRAGED!' : ''}`, x + 14, y + 26, 16, '#ffd166');
  ctx.fillStyle = '#171126'; roundRect(ctx, x + 292, y + 10, w - 372, 20, 5); ctx.fill();
  const frac = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = boss.enraged ? '#ff5d00' : '#e63946';
  if (frac > 0) { roundRect(ctx, x + 292, y + 10, (w - 372) * frac, 20, 5); ctx.fill(); }
  text(ctx, `${boss.hp}/${boss.maxHp}`, x + w - 14, y + 26, 16, '#fff', 'right');
}

// ---------- screens ----------
export function drawTitleScreen(ctx, view, time, squadUnits, foeUnits) {
  text(ctx, 'EMBERFALL', VIEW_W / 2, 118, 84, GOLD, 'center');
  text(ctx, 'T A C T I C S', VIEW_W / 2, 168, 40, INK, 'center');
  text(ctx, 'Wardens of the Ashen Vale — oil, fire, lightning and high ground decide every battle.', VIEW_W / 2, 206, 19, MUTED, 'center', false);
  // squad vs foes lineup
  squadUnits.forEach((u, i) => drawUnit(ctx, u, 228 + i * 88, 392, 92, time));
  text(ctx, 'THE FIVE WARDENS', 228 + 2 * 88, 428, 16, '#2ec4b6', 'center');
  foeUnits.forEach((u, i) => drawUnit(ctx, u, 692 + i * 90, 392, 92, time));
  text(ctx, 'THE ASHEN VALE', 692 + 2 * 90, 428, 16, '#e63946', 'center');
  text(ctx, 'VS', VIEW_W / 2, 356, 34, GOLD, 'center');
  const features = ['▦ 12×9 grid · per-unit initiative turns', '◍ Oil ignites · ϟ wet foes conduct lightning', '⌖ Damage forecast explains every miss'];
  features.forEach((f, i) => text(ctx, f, VIEW_W / 2, 470 + i * 30, 18, INK, 'center', false));
  drawButton(ctx, view, 'start-campaign', VIEW_W / 2 - 170, 572, 340, 58, '▶  BEGIN THE CAMPAIGN', { primary: true, size: 21 });
  drawButton(ctx, view, 'help', VIEW_W / 2 - 170, 642, 164, 42, 'HOW TO PLAY', { size: 15 });
  drawButton(ctx, view, 'mute', VIEW_W / 2 + 6, 642, 164, 42, view.muted ? 'UNMUTE (M)' : 'MUTE (M)', { size: 15 });
  if (view.best) text(ctx, `Best campaign: ${view.best}`, VIEW_W / 2, 706, 14, MUTED, 'center', false);
}
export function drawCampaignScreen(ctx, view, campaign, squadUnits, time) {
  text(ctx, 'THE ASHEN VALE CAMPAIGN', 48, 64, 36, GOLD);
  text(ctx, 'Three missions. Squad wounds carry over — heal between battles, choose an upgrade after each victory.', 48, 94, 17, MUTED, 'left', false);
  // winding path map
  panelBox(ctx, 40, 118, 760, 372);
  const nodes = [{ x: 170, y: 356 }, { x: 420, y: 238 }, { x: 660, y: 330 }];
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 5; ctx.setLineDash([3, 11]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(nodes[0].x, nodes[0].y);
  ctx.quadraticCurveTo(300, 300, nodes[1].x, nodes[1].y);
  ctx.quadraticCurveTo(560, 210, nodes[2].x, nodes[2].y); ctx.stroke(); ctx.setLineDash([]);
  // decorative terrain: charwood stands, mire pools, ember rises
  for (const [x, y] of [[130, 215], [165, 200], [150, 240], [300, 425], [335, 410], [705, 432], [668, 448]]) {
    ctx.beginPath(); ctx.moveTo(x - 17, y + 16); ctx.lineTo(x, y - 24); ctx.lineTo(x + 17, y + 16); ctx.closePath();
    ctx.fillStyle = 'rgba(56,102,63,0.75)'; ctx.fill();
    ctx.fillStyle = '#3a2a1e'; ctx.fillRect(x - 2.5, y + 14, 5, 9);
  }
  for (const [x, y, w] of [[512, 448, 96], [300, 175, 78]]) {
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(61,126,166,0.65)'; ctx.fill();
    ctx.strokeStyle = 'rgba(200,240,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - w / 4, y); ctx.quadraticCurveTo(x, y - 7, x + w / 4, y); ctx.stroke();
  }
  for (const [x, y] of [[655, 195], [700, 210]]) {
    ctx.beginPath(); ctx.moveTo(x - 42, y + 26); ctx.lineTo(x, y - 34); ctx.lineTo(x + 42, y + 26); ctx.closePath();
    ctx.fillStyle = 'rgba(160,128,84,0.8)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 13, y - 12); ctx.lineTo(x, y - 34); ctx.lineTo(x + 13, y - 12); ctx.closePath();
    ctx.fillStyle = '#ff8500'; ctx.fill();
  }
  MISSIONS.forEach((mission, i) => {
    const n = nodes[i];
    const done = campaign.completed > i, current = campaign.missionIndex === i;
    ctx.beginPath(); ctx.arc(n.x, n.y, current ? 52 : 44, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#2d5a3d' : current ? '#7a4a12' : '#332a4a'; ctx.fill();
    ctx.strokeStyle = current ? GOLD : done ? '#57cc5e' : '#6b5f8a'; ctx.lineWidth = current ? 5 : 3; ctx.stroke();
    text(ctx, done ? '✓' : i === 2 ? '♜' : String(i + 1), n.x, n.y + 14, 38, done ? '#9be15d' : INK, 'center');
    text(ctx, mission.short, n.x, n.y + 78, 17, current ? GOLD : INK, 'center');
    text(ctx, mission.objective, n.x, n.y + 100, 13.5, MUTED, 'center', false);
    if (done) text(ctx, '★★★', n.x, n.y - 56, 18, GOLD, 'center');
  });
  // squad panel
  panelBox(ctx, 40, 506, 760, 176);
  text(ctx, 'YOUR SQUAD', 64, 540, 17, GOLD);
  squadUnits.forEach((u, i) => {
    const x = 64 + i * 148;
    ctx.fillStyle = '#241a38'; roundRect(ctx, x, 552, 136, 112, 10); ctx.fill();
    ctx.strokeStyle = '#2ec4b6'; ctx.lineWidth = 2; roundRect(ctx, x, 552, 136, 112, 10); ctx.stroke();
    ctx.save(); ctx.beginPath(); roundRect(ctx, x, 552, 136, 112, 10); ctx.clip();
    drawUnit(ctx, { ...u, flash: 0, shield: 0, overwatch: false }, x + 68, 642, 68, time);
    ctx.restore();
    ctx.fillStyle = 'rgba(18,12,28,0.88)'; roundRect(ctx, x + 18, 556, 100, 22, 6); ctx.fill();
    text(ctx, u.name, x + 68, 572, 15, INK, 'center');
    ctx.fillStyle = '#171126'; roundRect(ctx, x + 12, 646, 112, 12, 4); ctx.fill();
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > 0.4 ? '#57cc5e' : '#ef476f';
    if (frac > 0) { roundRect(ctx, x + 12, 646, 112 * frac, 12, 4); ctx.fill(); }
    text(ctx, `${u.hp}/${u.maxHp}`, x + 68, 656, 11, '#fff', 'center');
  });
  // right column: upgrade choice or mission briefing
  panelBox(ctx, 824, 118, 416, 564);
  if (view.upgradeChoices?.length) {
    text(ctx, 'VICTORY — CHOOSE AN UPGRADE', 1032, 162, 20, GOLD, 'center');
    text(ctx, 'One boon for the whole squad.', 1032, 190, 15, MUTED, 'center', false);
    view.upgradeChoices.forEach((upgrade, i) => {
      const y = 214 + i * 132;
      ctx.fillStyle = '#33254d'; roundRect(ctx, 848, y, 368, 116, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,75,0.8)'; ctx.lineWidth = 2.2; roundRect(ctx, 848, y, 368, 116, 12); ctx.stroke();
      text(ctx, upgrade.icon, 892, y + 72, 44, GOLD, 'center');
      text(ctx, upgrade.name, 934, y + 46, 21, INK);
      wrapText(ctx, upgrade.desc, 934, y + 74, 262, 15, MUTED);
      view.buttons.push({ id: `upgrade-${i}`, x: 848, y, w: 368, h: 116 });
    });
  } else {
    const mission = MISSIONS[Math.min(campaign.missionIndex, 2)];
    text(ctx, mission.name.toUpperCase(), 1032, 162, 19, GOLD, 'center');
    wrapText(ctx, mission.story, 856, 202, 352, 16.5, INK);
    text(ctx, `◎ ${mission.objective}`, 856, 292, 16, '#ffb3ba');
    text(ctx, `Foes: ${mission.enemies.length}`, 856, 330, 16, MUTED);
    drawButton(ctx, view, 'start-mission', 872, 560, 320, 60, `▶  START MISSION ${mission.id}`, { primary: true, size: 20 });
  }
}
export function drawEndScreen(ctx, view, result, battle, campaign) {
  ctx.fillStyle = 'rgba(12,8,20,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panelBox(ctx, VIEW_W / 2 - 330, 130, 660, 430);
  const victory = result === 'victory';
  text(ctx, victory ? '✦ VICTORY ✦' : 'THE VALE CLAIMS YOU', VIEW_W / 2, 212, 52, victory ? GOLD : '#ef476f', 'center');
  text(ctx, battle.mission.name, VIEW_W / 2, 252, 20, INK, 'center');
  const stats = [
    ['Rounds fought', battle.round], ['Foes defeated', battle.stats.kills],
    ['Wardens fallen', battle.stats.fallen], ['Damage dealt', battle.stats.damageDealt],
    ['Damage taken', battle.stats.damageTaken],
  ];
  stats.forEach(([label, value], i) => {
    text(ctx, label, VIEW_W / 2 - 190, 306 + i * 36, 18, MUTED, 'left', false);
    text(ctx, String(value), VIEW_W / 2 + 190, 306 + i * 36, 20, INK, 'right');
  });
  const label = victory
    ? (campaign.missionIndex >= 2 ? '▶  CAMPAIGN COMPLETE' : '▶  CHOOSE UPGRADE')
    : '↻  RETRY MISSION';
  drawButton(ctx, view, 'end-continue', VIEW_W / 2 - 170, 496, 340, 52, label, { primary: true, size: 19 });
}
export function drawHelpOverlay(ctx, view) {
  ctx.fillStyle = 'rgba(12,8,20,0.82)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panelBox(ctx, 190, 70, 900, 580);
  text(ctx, 'HOW TO PLAY — EMBERFALL TACTICS', VIEW_W / 2, 122, 30, GOLD, 'center');
  const rows = [
    ['Turn order', 'Units act one at a time in initiative order (bar at top). Each activation: move + one action.'],
    ['Move', 'Click a blue tile. Cyan = reachable; the gold path shows the route and its cost. Forest/hill/water cost 2.'],
    ['Attack', 'Pick an ability (1–4), then click a red-outlined foe. Hover first: the forecast breaks down hit % and damage.'],
    ['Cover & height', 'Forest gives −20% to be hit by ranged attacks. Hills give +10% hit, +2 damage, +1 bow range.'],
    ['Flanking', 'A foe beside your ally is flanked: +15% to hit. Counters may strike back — the forecast warns you.'],
    ['Combos', 'Engineer coats oil → Pyromancer ignites it. Wet foes (in water) conduct chain lightning. Shove foes into hazards.'],
    ['Overwatch', 'Ability 4: shoot the first foe that moves through your range.'],
    ['Keys', 'Tab next unit · Space end turn · Esc cancel · H help · M mute.'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 240, 172 + i * 52, 18, GOLD);
    wrapText(ctx, b, 420, 172 + i * 52, 620, 16, INK);
  });
  drawButton(ctx, view, 'close-help', VIEW_W / 2 - 110, 592, 220, 44, 'CLOSE (H)', { primary: true, size: 16 });
}
export function drawPauseOverlay(ctx, view) {
  ctx.fillStyle = 'rgba(12,8,20,0.7)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panelBox(ctx, VIEW_W / 2 - 220, 220, 440, 260);
  text(ctx, 'PAUSED', VIEW_W / 2, 292, 40, GOLD, 'center');
  drawButton(ctx, view, 'resume', VIEW_W / 2 - 140, 326, 280, 48, '▶ RESUME', { primary: true });
  drawButton(ctx, view, 'quit-title', VIEW_W / 2 - 140, 388, 280, 48, 'QUIT TO TITLE', {});
}
