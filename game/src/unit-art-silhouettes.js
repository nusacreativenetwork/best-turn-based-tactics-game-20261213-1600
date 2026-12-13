// unit-art-silhouettes.js — every class drawn procedurally with a distinct
// silhouette, weapon and palette, readable at contact-sheet size.
function shape(ctx, fill, stroke, draw) {
  ctx.beginPath(); draw();
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = stroke || 'rgba(20,12,24,0.85)'; ctx.lineJoin = 'round'; ctx.stroke();
}
function circle(ctx, x, y, r, fill) { shape(ctx, fill, null, () => ctx.arc(x, y, r, 0, Math.PI * 2)); }
function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.stroke();
}
const SKIN = '#f2c49b';

// drawUnit(ctx, unit, cx, groundY, size, time) — size ≈ tile size in px.
export function drawUnit(ctx, unit, cx, groundY, size, time = 0) {
  const bossScale = unit.boss ? 1.55 : unit.cls === 'brute' ? 1.28 : 1;
  const s = (size / 62) * bossScale;
  const dir = unit.side === 'player' ? 1 : -1;
  const bob = unit.cls === 'wraith' ? Math.sin(time * 2.4 + unit.id) * 3 : Math.sin(time * 2 + unit.id * 1.7) * 1.2;
  ctx.save();
  ctx.translate(cx, groundY + bob * s);
  ctx.scale(dir * s, s);
  // ground shadow
  ctx.beginPath(); ctx.ellipse(0, 2, 17 * bossScale, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(24,14,20,0.35)'; ctx.fill();
  if (unit.flash > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 18 * unit.flash; }
  const C = unit.color, A = unit.accent;
  switch (unit.cls) {
    case 'knight': drawKnight(ctx, C, A); break;
    case 'archer': drawArcher(ctx, C, A, false); break;
    case 'pyro': drawPyro(ctx, C, A, time); break;
    case 'storm': drawStorm(ctx, C, A, time); break;
    case 'engineer': drawEngineer(ctx, C, A); break;
    case 'wolf': drawWolf(ctx, C, A, time, unit.id); break;
    case 'hollow': drawArcher(ctx, C, A, true); break;
    case 'brute': drawBrute(ctx, C, A); break;
    case 'wraith': drawWraith(ctx, C, A, time); break;
    case 'boss': drawBoss(ctx, C, A, time); break;
    default: drawKnight(ctx, C, A);
  }
  ctx.restore();
  if (unit.shield > 0) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, groundY - 24 * s, 27 * s, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(140,220,255,0.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.stroke();
    ctx.restore();
  }
  if (unit.overwatch) {
    ctx.save(); ctx.fillStyle = '#ffd166'; ctx.font = `bold ${Math.round(15 * s)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.fillText('◎', cx + 20 * s, groundY - 46 * s); ctx.restore();
  }
}
function legs(ctx, color, spread = 7) {
  limb(ctx, -3, -16, -spread, 0, 6, color);
  limb(ctx, 3, -16, spread, 0, 6, color);
}
function drawKnight(ctx, C, A) {
  // flowing cape behind
  shape(ctx, '#274b73', null, () => { ctx.moveTo(-6, -44); ctx.lineTo(-20, -4); ctx.lineTo(-4, -8); ctx.lineTo(-2, -40); ctx.closePath(); });
  legs(ctx, '#4a4e69');
  // torso armour
  shape(ctx, C, null, () => { ctx.moveTo(-10, -42); ctx.lineTo(10, -42); ctx.lineTo(8, -14); ctx.lineTo(-8, -14); ctx.closePath(); });
  shape(ctx, A, null, () => { ctx.moveTo(-10, -42); ctx.lineTo(10, -42); ctx.lineTo(9, -36); ctx.lineTo(-9, -36); ctx.closePath(); });
  circle(ctx, 0, -30, 4, A); // chest emblem
  // helmet + plume
  circle(ctx, 0, -50, 8.5, '#c9d4e3');
  shape(ctx, '#d1495b', null, () => { ctx.moveTo(-2, -58); ctx.quadraticCurveTo(-16, -64, -18, -50); ctx.quadraticCurveTo(-8, -54, -1, -52); ctx.closePath(); });
  ctx.fillStyle = '#26324a'; ctx.fillRect(1, -52, 7, 3); // visor slit
  // big heater shield (front)
  shape(ctx, '#2f6690', '#ffd166', () => {
    ctx.moveTo(9, -44); ctx.lineTo(24, -44); ctx.lineTo(24, -22);
    ctx.quadraticCurveTo(24, -10, 16.5, -6); ctx.quadraticCurveTo(9, -10, 9, -22); ctx.closePath();
  });
  shape(ctx, A, null, () => { ctx.moveTo(14.5, -40); ctx.lineTo(18.5, -40); ctx.lineTo(18.5, -16); ctx.lineTo(14.5, -16); ctx.closePath(); });
  // raised sword
  limb(ctx, -9, -38, -17, -48, 5.5, C);
  limb(ctx, -17, -48, -26, -66, 4, '#e8eef7');
  limb(ctx, -21, -53, -14, -57, 3.5, A);
}
function drawArcher(ctx, C, A, hollow) {
  // cloak
  shape(ctx, hollow ? '#3d365e' : '#2d5a3d', null, () => {
    ctx.moveTo(-4, -46); ctx.lineTo(-17, -2); ctx.lineTo(-6, -6); ctx.lineTo(0, -14); ctx.lineTo(2, -44); ctx.closePath();
  });
  legs(ctx, hollow ? '#2e2a4a' : '#5b4a35', 8);
  shape(ctx, C, null, () => { ctx.moveTo(-8, -42); ctx.lineTo(8, -42); ctx.lineTo(6, -14); ctx.lineTo(-6, -14); ctx.closePath(); });
  limb(ctx, -7, -24, 7, -24, 4, hollow ? '#191527' : '#7a5a38'); // belt
  // quiver
  limb(ctx, -9, -44, -13, -30, 6, hollow ? '#241f3d' : '#8a623d');
  limb(ctx, -11, -46, -13, -52, 2, A); limb(ctx, -8, -46, -9, -53, 2, A);
  // hood + face
  shape(ctx, hollow ? '#4a4270' : '#35704a', null, () => {
    ctx.moveTo(-9, -40); ctx.quadraticCurveTo(-11, -60, 2, -61); ctx.quadraticCurveTo(13, -58, 10, -42);
    ctx.quadraticCurveTo(0, -47, -9, -40); ctx.closePath();
  });
  circle(ctx, 2, -50, 6.5, hollow ? '#d8d2f0' : SKIN);
  if (hollow) { circle(ctx, 4, -51, 1.8, '#7ef0ff'); circle(ctx, 8, -51, 1.8, '#7ef0ff'); }
  // longbow, drawn
  ctx.beginPath(); ctx.arc(16, -34, 21, -1.25, 1.25);
  ctx.lineWidth = 3.6; ctx.strokeStyle = hollow ? '#b8aee0' : '#8a5a2b'; ctx.stroke();
  const topX = 16 + 21 * Math.cos(-1.25), topY = -34 + 21 * Math.sin(-1.25);
  const botX = 16 + 21 * Math.cos(1.25), botY = -34 + 21 * Math.sin(1.25);
  limb(ctx, topX, topY, 8, -34, 1.6, '#f5f0e0'); limb(ctx, botX, botY, 8, -34, 1.6, '#f5f0e0');
  limb(ctx, 2, -34, 34, -34, 2.6, hollow ? '#cfc7ff' : '#d9c9a3'); // arrow
  shape(ctx, A, null, () => { ctx.moveTo(34, -37); ctx.lineTo(40, -34); ctx.lineTo(34, -31); ctx.closePath(); });
  limb(ctx, 6, -38, 20, -34, 5, C); // bow arm
}
function drawPyro(ctx, C, A, time) {
  // robe
  shape(ctx, C, null, () => { ctx.moveTo(-7, -42); ctx.lineTo(7, -42); ctx.lineTo(14, 0); ctx.lineTo(-14, 0); ctx.closePath(); });
  shape(ctx, '#8e2438', null, () => { ctx.moveTo(-3, -42); ctx.lineTo(3, -42); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); });
  limb(ctx, -8, -26, 8, -26, 4, A);
  circle(ctx, 0, -50, 7.5, SKIN);
  // tall pointed hat, bent tip
  shape(ctx, '#a4133c', null, () => {
    ctx.moveTo(-11, -54); ctx.quadraticCurveTo(-4, -78, 12, -84); ctx.quadraticCurveTo(4, -68, 9, -55); ctx.closePath();
  });
  ctx.beginPath(); ctx.ellipse(0, -54, 13, 3.6, 0, 0, Math.PI * 2); ctx.fillStyle = '#7f0f2e'; ctx.fill();
  limb(ctx, -8, -58, 8, -57, 4, A);
  // staff with flame orb
  limb(ctx, 13, 0, 17, -58, 4, '#6b4226');
  const flicker = 1 + Math.sin(time * 9) * 0.14;
  circle(ctx, 17, -64, 8 * flicker, '#ff8500');
  circle(ctx, 17, -64, 5 * flicker, '#ffb703');
  circle(ctx, 17, -65, 2.6, '#fff3b0');
  limb(ctx, 6, -38, 15, -46, 5, C);
  limb(ctx, -6, -38, -14, -30, 5, C);
  circle(ctx, -15, -29, 3.4, '#ffb703'); // ember in off hand
}
function drawStorm(ctx, C, A, time) {
  shape(ctx, '#463a8f', null, () => { ctx.moveTo(-6, -46); ctx.lineTo(-19, -2); ctx.lineTo(-5, -6); ctx.lineTo(0, -16); ctx.closePath(); });
  shape(ctx, C, null, () => { ctx.moveTo(-8, -42); ctx.lineTo(8, -42); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.closePath(); });
  shape(ctx, A, null, () => { // lightning sash
    ctx.moveTo(2, -42); ctx.lineTo(-3, -28); ctx.lineTo(1, -28); ctx.lineTo(-4, -14); ctx.lineTo(6, -30); ctx.lineTo(2, -30); ctx.lineTo(7, -42); ctx.closePath();
  });
  circle(ctx, 0, -50, 7.5, SKIN);
  // tall hood
  shape(ctx, '#5546b8', null, () => {
    ctx.moveTo(-9, -40); ctx.quadraticCurveTo(-10, -66, 4, -70); ctx.quadraticCurveTo(14, -64, 10, -42);
    ctx.quadraticCurveTo(0, -48, -9, -40); ctx.closePath();
  });
  circle(ctx, 3, -51, 1.7, '#aef1ff');
  // lightning staff
  limb(ctx, 14, 0, 15, -52, 4, '#3d348b');
  shape(ctx, '#ffe45e', '#d9a400', () => {
    ctx.moveTo(19, -74); ctx.lineTo(10, -56); ctx.lineTo(15, -56); ctx.lineTo(11, -44); ctx.lineTo(22, -60); ctx.lineTo(16, -60); ctx.closePath();
  });
  limb(ctx, 6, -38, 14, -44, 5, C);
  if (Math.sin(time * 7) > 0.55) { // spark crackle
    limb(ctx, -12, -34, -18, -40, 1.8, '#aef1ff'); limb(ctx, -18, -40, -15, -46, 1.8, '#aef1ff');
  }
}
function drawEngineer(ctx, C, A) {
  // bulky backpack with oil flask
  shape(ctx, '#8a5a2b', null, () => { ctx.moveTo(-16, -46); ctx.lineTo(-5, -46); ctx.lineTo(-5, -18); ctx.lineTo(-16, -18); ctx.closePath(); });
  circle(ctx, -10.5, -52, 6, '#5b8e7d'); // oil tank
  limb(ctx, -10, -46, -2, -40, 3, '#3f3f46');
  legs(ctx, '#5b4a35', 8);
  shape(ctx, C, null, () => { ctx.moveTo(-9, -42); ctx.lineTo(9, -42); ctx.lineTo(8, -14); ctx.lineTo(-8, -14); ctx.closePath(); });
  shape(ctx, '#f4a261', null, () => { ctx.moveTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(8.6, -28); ctx.lineTo(-8.6, -28); ctx.closePath(); });
  circle(ctx, 0, -50, 8, SKIN);
  // cap + goggles
  shape(ctx, '#bc6c25', null, () => { ctx.moveTo(-9, -54); ctx.quadraticCurveTo(0, -64, 9, -54); ctx.lineTo(13, -52); ctx.lineTo(-9, -52); ctx.closePath(); });
  circle(ctx, 2, -51, 3.6, '#aef1ff'); circle(ctx, 8.5, -51, 3.2, '#aef1ff');
  limb(ctx, -8, -52, 12, -52, 2.4, '#3f3f46');
  // big wrench raised
  limb(ctx, 8, -38, 16, -46, 5.5, C);
  limb(ctx, 16, -46, 24, -60, 4.5, '#adb5bd');
  ctx.beginPath(); ctx.arc(26, -63, 6, 0.7, 5.4); ctx.lineWidth = 5; ctx.strokeStyle = '#ced4da'; ctx.stroke();
  // oil flask in off hand
  limb(ctx, -8, -36, -15, -28, 5, C);
  circle(ctx, -16, -25, 5, '#5b8e7d'); limb(ctx, -16, -30, -16, -33, 3, '#3f3f46');
}
function drawWolf(ctx, C, A, time, id) {
  const run = Math.sin(time * 6 + id * 2) * 3;
  // tail
  limb(ctx, -16, -22, -27, -30 + run, 5, '#6d4c41');
  // legs
  limb(ctx, -11, -14, -13 + run, 0, 5, '#5d4037'); limb(ctx, -6, -14, -4 - run, 0, 5, '#6d4c41');
  limb(ctx, 9, -14, 11 - run, 0, 5, '#5d4037'); limb(ctx, 14, -14, 16 + run, 0, 5, '#6d4c41');
  // body with ember mane
  shape(ctx, C, null, () => { ctx.moveTo(-18, -26); ctx.quadraticCurveTo(0, -34, 16, -27); ctx.lineTo(15, -13); ctx.quadraticCurveTo(0, -9, -16, -13); ctx.closePath(); });
  shape(ctx, A, null, () => { // spiky ember mane
    ctx.moveTo(2, -30); ctx.lineTo(6, -40); ctx.lineTo(9, -31); ctx.lineTo(14, -39); ctx.lineTo(15, -29); ctx.lineTo(19, -34); ctx.lineTo(17, -24); ctx.lineTo(4, -24); ctx.closePath();
  });
  // head + snout + ear
  shape(ctx, '#795548', null, () => { ctx.moveTo(12, -32); ctx.lineTo(30, -24); ctx.lineTo(31, -19); ctx.lineTo(18, -17); ctx.lineTo(12, -22); ctx.closePath(); });
  shape(ctx, '#5d4037', null, () => { ctx.moveTo(13, -31); ctx.lineTo(15, -41); ctx.lineTo(19, -32); ctx.closePath(); });
  circle(ctx, 20, -27, 2, '#ffcf3f');
  shape(ctx, '#fff', null, () => { ctx.moveTo(26, -20); ctx.lineTo(28, -20); ctx.lineTo(27, -16); ctx.closePath(); }); // fang
}
function drawBrute(ctx, C, A) {
  legs(ctx, '#5e2b20', 10);
  // huge torso + shoulder pads
  shape(ctx, C, null, () => { ctx.moveTo(-17, -44); ctx.lineTo(17, -44); ctx.lineTo(13, -12); ctx.lineTo(-13, -12); ctx.closePath(); });
  circle(ctx, -17, -42, 9, '#7a2e1f'); circle(ctx, 17, -42, 9, '#7a2e1f');
  shape(ctx, A, null, () => { ctx.moveTo(-17, -28); ctx.lineTo(17, -28); ctx.lineTo(16, -22); ctx.lineTo(-16, -22); ctx.closePath(); });
  // glowing cracks
  limb(ctx, -8, -40, -3, -30, 2.2, '#ffb703'); limb(ctx, 6, -38, 2, -29, 2.2, '#ff8500');
  circle(ctx, 0, -52, 8, '#a85b47');
  shape(ctx, '#3d1d16', null, () => { ctx.moveTo(-8, -56); ctx.lineTo(8, -56); ctx.lineTo(6, -62); ctx.lineTo(-6, -62); ctx.closePath(); }); // brow plate
  circle(ctx, 3, -51, 1.8, '#ffcf3f'); circle(ctx, -3, -51, 1.8, '#ffcf3f');
  // massive club
  limb(ctx, 16, -38, 26, -50, 8, C);
  shape(ctx, '#6b4226', null, () => { ctx.moveTo(24, -52); ctx.lineTo(38, -74); ctx.lineTo(46, -68); ctx.lineTo(32, -46); ctx.closePath(); });
  circle(ctx, 38, -66, 3, '#ffb703');
  limb(ctx, -16, -36, -24, -20, 8, C);
}
function drawWraith(ctx, C, A, time) {
  // tattered floating cloak, no legs
  shape(ctx, 'rgba(33,110,102,0.92)', null, () => {
    ctx.moveTo(-6, -48); ctx.quadraticCurveTo(-20, -30, -15, -6);
    ctx.lineTo(-9, -13); ctx.lineTo(-4, -4); ctx.lineTo(1, -14); ctx.lineTo(6, -3); ctx.lineTo(11, -13); ctx.lineTo(15, -7);
    ctx.quadraticCurveTo(18, -32, 6, -48); ctx.closePath();
  });
  shape(ctx, 'rgba(20,70,66,0.9)', null, () => { ctx.moveTo(-4, -46); ctx.lineTo(4, -46); ctx.lineTo(8, -16); ctx.lineTo(-8, -16); ctx.closePath(); });
  // deep hood, glowing eyes
  shape(ctx, '#175e57', null, () => {
    ctx.moveTo(-10, -42); ctx.quadraticCurveTo(-12, -64, 2, -66); ctx.quadraticCurveTo(15, -62, 11, -42);
    ctx.quadraticCurveTo(0, -49, -10, -42); ctx.closePath();
  });
  circle(ctx, 2, -53, 6.5, '#0d2b28');
  circle(ctx, 0, -54, 1.9, '#7ef0ff'); circle(ctx, 6, -54, 1.9, '#7ef0ff');
  // claw arms
  limb(ctx, 7, -38, 18, -30, 5, C);
  limb(ctx, 18, -30, 24, -34, 2, A); limb(ctx, 18, -30, 25, -29, 2, A); limb(ctx, 18, -30, 23, -24, 2, A);
  limb(ctx, -7, -38, -16, -28, 5, C);
  if (Math.sin(time * 5) > 0.3) circle(ctx, 20, -40, 3, 'rgba(126,240,255,0.8)');
}
function drawBoss(ctx, C, A, time) {
  // great cape
  shape(ctx, '#4a0e18', null, () => { ctx.moveTo(-8, -48); ctx.lineTo(-26, 0); ctx.lineTo(-8, -4); ctx.lineTo(-3, -44); ctx.closePath(); });
  legs(ctx, '#3d2430', 9);
  // ornate armour
  shape(ctx, C, null, () => { ctx.moveTo(-14, -46); ctx.lineTo(14, -46); ctx.lineTo(11, -13); ctx.lineTo(-11, -13); ctx.closePath(); });
  shape(ctx, A, null, () => { ctx.moveTo(-14, -46); ctx.lineTo(14, -46); ctx.lineTo(13, -39); ctx.lineTo(-13, -39); ctx.closePath(); });
  circle(ctx, 0, -31, 5.5, '#ff8500'); circle(ctx, 0, -31, 3, '#ffe45e'); // ember heart
  circle(ctx, -15, -44, 8, '#5e1220'); circle(ctx, 15, -44, 8, '#5e1220'); // pauldrons
  // horned helm
  circle(ctx, 0, -54, 9, '#6e1423');
  shape(ctx, '#e8dcc3', null, () => { ctx.moveTo(-7, -60); ctx.quadraticCurveTo(-20, -66, -22, -52); ctx.quadraticCurveTo(-13, -56, -7, -54); ctx.closePath(); });
  shape(ctx, '#e8dcc3', null, () => { ctx.moveTo(7, -60); ctx.quadraticCurveTo(20, -66, 22, -52); ctx.quadraticCurveTo(13, -56, 7, -54); ctx.closePath(); });
  ctx.fillStyle = '#ffcf3f'; ctx.fillRect(-6, -56, 12, 3.4); // burning visor
  // flaming greatsword
  limb(ctx, 13, -40, 20, -50, 6.5, C);
  const flicker = 1 + Math.sin(time * 11) * 0.1;
  shape(ctx, '#ff6d00', null, () => {
    ctx.moveTo(20, -50); ctx.lineTo(34 * flicker, -82); ctx.lineTo(40, -76); ctx.lineTo(27, -46); ctx.closePath();
  });
  shape(ctx, '#ffe45e', null, () => { ctx.moveTo(23, -50); ctx.lineTo(33, -74); ctx.lineTo(36, -71); ctx.lineTo(27, -48); ctx.closePath(); });
  limb(ctx, 15, -46, 24, -54, 4, A);
  // tower shield
  shape(ctx, '#5e1220', A, () => {
    ctx.moveTo(-24, -44); ctx.lineTo(-11, -44); ctx.lineTo(-11, -8); ctx.lineTo(-24, -8); ctx.closePath();
  });
  circle(ctx, -17.5, -27, 4.5, '#ff8500');
}
export function classIconGlyph(cls) {
  return { knight: '⛨', archer: '➶', pyro: '✺', storm: '⚡', engineer: '⚒', wolf: '♞', hollow: '➶', brute: '✹', wraith: '◐', boss: '♜' }[cls] || '●';
}
