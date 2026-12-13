// main.js — Emberfall Tactics: screens, input, animation, campaign flow,
// ?shot= screenshot staging and ?autotest=1 (AI plays full missions).
import { VIEW_W, VIEW_H, drawBackdrop, drawBoardScene, pixelToTile, tileCenter } from './canvas-board-renderer.js';
import {
  drawTopBar, drawSidePanel, drawBottomBar, drawBossBar, drawTitleScreen,
  drawCampaignScreen, drawEndScreen, drawHelpOverlay, drawPauseOverlay,
} from './hud-turn-order-bar.js';
import { MISSIONS, upgradeChoicesFor } from './campaign-missions.js';
import { createBattle, moveUnit, useAbility, setOverwatch, endActivation, activeUnit, makeUnit } from './battle-engine.js';
import { computeMoveRange, abilityRangeTiles, pathTo } from './pathfinding-move-range.js';
import { forecastAttack } from './damage-forecast.js';
import { playAiActivation } from './enemy-ai.js';
import { tilesInRadius, unitAt, describeTile, tileKey } from './grid-and-terrain.js';
import { stageCoverShot, stageAoeShot, stageBossShot, stageCampaignShot } from './shot-staging.js';
import { playSound, setMuted, isMuted } from './audio-synth.js';
import { createSeededRandom } from './seeded-random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotMode = params.get('shot');

const game = {
  screen: 'title', battle: null, campaign: null, upgradeChoices: null,
  selectedAbility: 0, hover: null, mouse: { x: 0, y: 0 }, buttons: [],
  animating: false, aiTimer: 0, help: false, paused: false, endShown: false,
  projectiles: [], best: loadBest(), time: 0,
};
function loadBest() { try { return localStorage.getItem('emberfall-best') || ''; } catch { return ''; } }
function saveBest(value) { try { localStorage.setItem('emberfall-best', value); } catch { /* private mode */ } }
function freshCampaign() {
  return { missionIndex: 0, completed: 0, bonusHp: 0, bonusDmg: 0, bonusMove: 0, bonusHit: 0, startShield: 0, squadHp: {} };
}
function squadPreviewUnits(campaign) {
  return ['knight', 'archer', 'pyro', 'storm', 'engineer'].map((cls, i) => makeUnit(cls, 'player', i, 0, campaign));
}
function foePreviewUnits() {
  return ['wolf', 'hollow', 'brute', 'wraith', 'boss'].map((cls, i) => makeUnit(cls, 'enemy', i, 0));
}

function startMission(index) {
  game.battle = createBattle(MISSIONS[index], seed + index * 101, game.campaign);
  game.screen = 'battle'; game.selectedAbility = 0; game.endShown = false; game.aiTimer = 0.6;
  statusEl.textContent = `${MISSIONS[index].name}. ${MISSIONS[index].objective}.`;
  playSound('turn');
}
function currentView() {
  const battle = game.battle;
  const active = battle ? activeUnit(battle) : null;
  const view = {
    active, mouse: game.mouse, buttons: game.buttons, muted: isMuted(),
    selectedAbility: game.selectedAbility, hover: game.hover,
    animating: game.animating, projectiles: game.projectiles,
    moveRange: null, attackTiles: null, aoeTiles: null, forecast: null,
    aoeForecast: null, hoverInfo: null, pathPreview: null, pathCost: null,
    best: game.best, upgradeChoices: game.upgradeChoices,
  };
  if (game.shotView) Object.assign(view, game.shotView);
  if (!battle || !active || game.shotView) return view;
  if (active.side === 'player' && !battle.over) {
    view.moveRange = computeMoveRange(battle, active);
    const ability = selectedAbilityDef(active);
    if (ability && !active.acted) view.attackTiles = abilityRangeTiles(battle, active, ability);
    if (game.hover) {
      const node = view.moveRange.get(tileKey(game.hover.x, game.hover.y));
      if (node && node.cost > 0) { view.pathPreview = pathTo(view.moveRange, game.hover.x, game.hover.y); view.pathCost = node.cost; }
      buildHoverForecast(view, battle, active, ability);
    }
  } else if (game.hover) {
    const d = describeTile(battle, game.hover.x, game.hover.y);
    view.hoverInfo = { title: d.name, body: d.blurb };
  }
  return view;
}
function selectedAbilityDef(active) {
  if (game.selectedAbility === 3) return { id: 'overwatch', name: 'Overwatch', icon: '◎', kind: 'self', minRange: 0, maxRange: 0, dmg: [0, 0] };
  return active.abilities[game.selectedAbility] || active.abilities[0];
}
function buildHoverForecast(view, battle, active, ability) {
  const { x, y } = game.hover;
  const target = unitAt(battle, x, y);
  const inRange = view.attackTiles?.some(t => t.x === x && t.y === y);
  if (ability && inRange && !active.acted) {
    if ((ability.kind === 'melee' || ability.kind === 'ranged' || ability.kind === 'chain') && target && target.side !== active.side) {
      view.forecast = { attacker: active, defender: target, ability, forecast: forecastAttack(battle, active, target, ability) };
      return;
    }
    if (ability.kind === 'aoe' || (ability.kind === 'tile' && ability.oil)) {
      view.aoeTiles = tilesInRadius(x, y, ability.radius || 1);
      const targets = [];
      for (const t of view.aoeTiles) {
        const victim = unitAt(battle, t.x, t.y);
        if (victim && victim.side !== active.side)
          targets.push({ defender: victim, forecast: forecastAttack(battle, active, victim, ability) });
      }
      view.aoeForecast = {
        ability, targets,
        ignitesOil: !!ability.ignite && view.aoeTiles.some(t => battle.overlays[tileKey(t.x, t.y)]?.oil),
        oilCoat: !!ability.oil,
      };
      return;
    }
    if (ability.kind === 'heal' && target && target.side === active.side) {
      view.hoverInfo = { title: `${ability.icon} ${ability.name}`, body: `Heal ${target.name} for ${ability.dmg[0]}–${ability.dmg[1]} HP. Click to patch up.` };
      return;
    }
  }
  if (target) {
    view.hoverInfo = {
      title: `${target.name} — ${target.className}`,
      body: `HP ${target.hp}/${target.maxHp} · move ${target.move} · initiative ${target.initiative}. ${target.intent ? `Intent: ${target.intent.text}.` : ''}`,
    };
  } else {
    const d = describeTile(battle, x, y);
    view.hoverInfo = { title: d.name, body: d.blurb };
  }
}

// ---------- events -> animation / sound / floating text ----------
function spawnFloater(battle, x, y, text, color, size = 22) {
  const c = tileCenter(x, y);
  battle.floaters.push({ x: c.x, y: c.y - 34, text, color, size, life: 1.4 });
}
function spawnParticles(battle, x, y, color, count = 14, speed = 130) {
  const c = tileCenter(x, y);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
    battle.fx.push({ x: c.x, y: c.y - 18, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60, r: 2.5 + Math.random() * 3.5, color, life: 0.9 });
  }
}
function animateEvents(battle, events) {
  for (const e of events) {
    if (e.type === 'damage') { spawnFloater(battle, e.x, e.y, `-${e.amount}`, e.kind === 'fire' ? '#ff9e45' : e.kind === 'lightning' ? '#aef1ff' : '#ffd166', 24); spawnParticles(battle, e.x, e.y, '#ffb703', 10); playSound('hit'); }
    else if (e.type === 'miss') { spawnFloater(battle, e.x, e.y, `MISS — ${e.reason}`, '#cfc7ff', 17); playSound('miss'); }
    else if (e.type === 'heal') { spawnFloater(battle, e.x, e.y, `+${e.amount} HP`, '#7be495', 21); spawnParticles(battle, e.x, e.y, '#7be495', 12, 80); playSound('heal'); }
    else if (e.type === 'combo') { spawnFloater(battle, e.x, e.y, e.text, '#ffe45e', 20); }
    else if (e.type === 'death') { spawnParticles(battle, e.x, e.y, '#e63946', 26, 170); playSound('death'); }
    else if (e.type === 'ignite') { spawnParticles(battle, e.x, e.y, '#ff8500', 16, 120); }
    else if (e.type === 'aoe') { spawnParticles(battle, e.x, e.y, '#ff6d00', 34, 220); playSound('fire'); }
    else if (e.type === 'chain') { playSound('lightning'); }
    else if (e.type === 'attack') {
      const attacker = battle.units.find(u => u.id === e.attackerId);
      const defender = battle.units.find(u => u.id === e.defenderId);
      if (attacker && defender && e.kind !== 'melee') {
        const a = tileCenter(attacker.px, attacker.py), b = tileCenter(defender.px, defender.py);
        game.projectiles.push({
          x: a.x, y: a.y - 34, tx: b.x, ty: b.y - 30,
          vx: (b.x - a.x) * 3.2, vy: (b.y - a.y) * 3.2, life: 0.32,
          color: e.ability.includes('shot') || e.ability === 'pinning' ? '#ffe9b0' : '#ffb703',
        });
        playSound(e.ability.includes('shot') || e.ability === 'pinning' || e.ability === 'hpin' ? 'arrow' : 'fire');
      } else playSound('sword');
    }
    else if (e.type === 'battle-end') playSound(e.result === 'victory' ? 'victory' : 'defeat');
  }
}
function afterAction(events) {
  animateEvents(game.battle, events);
  const active = activeUnit(game.battle);
  if (active?.side === 'player') game.selectedAbility = 0;
  if (game.battle.over) game.endShown = true;
}

// ---------- input ----------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
  const ox = (rect.width - VIEW_W * scale) / 2, oy = (rect.height - VIEW_H * scale) / 2;
  return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
}
canvas.addEventListener('pointermove', (event) => {
  game.mouse = canvasPoint(event);
  game.hover = game.screen === 'battle' ? pixelToTile(game.mouse.x, game.mouse.y) : null;
});
canvas.addEventListener('pointerdown', (event) => {
  const point = canvasPoint(event);
  game.mouse = point;
  handleClick(point);
});
function handleClick(point) {
  const button = [...game.buttons].reverse().find(b => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
  if (button) { handleButton(button.id); return; }
  if (game.screen !== 'battle' || game.help || game.paused || game.animating || game.shotView) return;
  const battle = game.battle, active = activeUnit(battle);
  if (!active || active.side !== 'player' || battle.over) return;
  const tile = pixelToTile(point.x, point.y);
  if (!tile) return;
  const events = [];
  const ability = selectedAbilityDef(active);
  const target = unitAt(battle, tile.x, tile.y);
  const inAttackRange = !active.acted && ability && abilityRangeTiles(battle, active, ability)
    .some(t => t.x === tile.x && t.y === tile.y);
  const wantsAbility = inAttackRange && (
    ((ability.kind === 'melee' || ability.kind === 'ranged' || ability.kind === 'chain') && target && target.side !== active.side)
    || ability.kind === 'aoe' || ability.kind === 'tile'
    || (ability.kind === 'heal' && target && target.side === active.side));
  if (wantsAbility) {
    if (useAbility(battle, active, ability, tile.x, tile.y, events)) { afterAction(events); maybeAutoEnd(); return; }
  }
  if (ability?.kind === 'self' && game.selectedAbility === 3 && !active.acted) {
    if (setOverwatch(battle, active, events)) { afterAction(events); finishActivation(); return; }
  }
  if (moveUnit(battle, active, tile.x, tile.y, events)) {
    playSound('move'); afterAction(events); maybeAutoEnd();
  } else if (target && target.side === 'player' && target.id !== active.id) {
    statusEl.textContent = `${target.name} acts later in the turn order.`;
    playSound('select');
  }
}
function maybeAutoEnd() {
  const active = activeUnit(game.battle);
  if (game.battle.over) { game.endShown = true; return; }
  if (active && active.side === 'player' && active.acted && active.moveLeft <= 0) finishActivation();
}
function finishActivation() {
  const events = [];
  endActivation(game.battle, events);
  animateEvents(game.battle, events);
  game.selectedAbility = 0; game.aiTimer = 0.55;
  const active = activeUnit(game.battle);
  if (active) statusEl.textContent = `${active.name} (${active.className}) to act. Round ${game.battle.round}.`;
  if (game.battle.over) game.endShown = true;
}
function handleButton(id) {
  playSound('click');
  if (id === 'mute') { setMuted(!isMuted()); return; }
  if (id === 'help') { game.help = true; return; }
  if (id === 'close-help') { game.help = false; return; }
  if (id === 'resume') { game.paused = false; return; }
  if (id === 'quit-title') { game.paused = false; game.screen = 'title'; game.battle = null; return; }
  if (id === 'start-campaign') { game.campaign = freshCampaign(); game.upgradeChoices = null; game.screen = 'campaign'; return; }
  if (id === 'start-mission') { startMission(game.campaign.missionIndex); return; }
  if (id.startsWith('ability-')) {
    game.selectedAbility = Number(id.split('-')[1]);
    const active = activeUnit(game.battle);
    if (game.selectedAbility === 3 && active && !active.acted) {
      const events = [];
      if (setOverwatch(game.battle, active, events)) { afterAction(events); finishActivation(); }
    }
    return;
  }
  if (id === 'end-turn') { finishActivation(); return; }
  if (id.startsWith('upgrade-')) {
    const upgrade = game.upgradeChoices[Number(id.split('-')[1])];
    applyUpgrade(upgrade);
    game.upgradeChoices = null;
    game.screen = 'campaign';
    return;
  }
  if (id === 'end-continue') {
    const battle = game.battle;
    if (battle.over === 'victory') {
      // carry squad HP (partial heal between missions)
      for (const u of battle.units) if (u.side === 'player')
        game.campaign.squadHp[u.cls] = u.hp > 0 ? Math.min(u.maxHp, u.hp + Math.ceil(u.maxHp * 0.35)) : Math.ceil(u.maxHp * 0.5);
      game.campaign.completed = game.campaign.missionIndex + 1;
      if (game.campaign.missionIndex >= 2) {
        game.best = 'Campaign complete — Vale Gate opened!';
        saveBest(game.best);
        game.campaign = freshCampaign(); game.screen = 'title'; game.battle = null;
      } else {
        game.campaign.missionIndex++;
        game.upgradeChoices = upgradeChoicesFor(game.campaign.missionIndex, createSeededRandom(seed + game.campaign.missionIndex * 77));
        game.screen = 'campaign';
      }
    } else {
      startMission(game.campaign.missionIndex); // retry
    }
    game.endShown = false;
  }
}
function applyUpgrade(upgrade) {
  const c = game.campaign;
  if (upgrade.id === 'vitality') { c.bonusHp += 6; for (const k of Object.keys(c.squadHp)) c.squadHp[k] += 6; }
  if (upgrade.id === 'edge') c.bonusDmg += 1;
  if (upgrade.id === 'swift') c.bonusMove += 1;
  if (upgrade.id === 'ward') c.startShield += 5;
  if (upgrade.id === 'focus') c.bonusHit += 5;
  if (upgrade.id === 'secondwind') c.squadHp = {};
}
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (key === 'h') { game.help = !game.help; return; }
  if (key === 'p' || (key === 'escape' && game.screen === 'battle' && game.selectedAbility === 0)) { game.paused = !game.paused; return; }
  if (game.screen !== 'battle' || game.help || game.paused) {
    if (key === 'enter' && game.screen === 'title') handleButton('start-campaign');
    return;
  }
  const active = activeUnit(game.battle);
  if (!active || active.side !== 'player' || game.battle.over) return;
  if (['1', '2', '3', '4'].includes(key)) handleButton(`ability-${Number(key) - 1}`);
  else if (key === 'escape') game.selectedAbility = 0;
  else if (key === ' ' || key === 'enter') { event.preventDefault(); finishActivation(); }
  else if (key === 'tab') {
    event.preventDefault();
    statusEl.textContent = 'Units act in initiative order — the next Warden is highlighted in the turn order bar.';
    playSound('select');
  }
});

// ---------- update / render ----------
function update(dt) {
  game.time += dt;
  const battle = game.battle;
  if (battle) {
    battle.shake = Math.max(0, battle.shake - dt * 26);
    for (const u of battle.units) {
      u.flash = Math.max(0, u.flash - dt * 3);
      const dx = u.x - u.px, dy = u.y - u.py;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01) { const step = Math.min(dist, dt * 7); u.px += dx / dist * step; u.py += dy / dist * step; }
      else { u.px = u.x; u.py = u.y; }
    }
    battle.fx = battle.fx.filter(p => (p.life -= dt) > 0);
    for (const p of battle.fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
    battle.floaters = battle.floaters.filter(f => (f.life -= dt) > 0);
    for (const f of battle.floaters) f.y -= dt * 34;
    game.projectiles = game.projectiles.filter(p => (p.life -= dt) > 0);
    for (const p of game.projectiles) { p.x += p.vx * dt; p.y += p.vy * dt; }
    // enemy activations play themselves with a readable pause
    const active = activeUnit(battle);
    if (game.screen === 'battle' && !game.shotView && !game.help && !game.paused && active?.side === 'enemy' && !battle.over) {
      game.aiTimer -= dt;
      if (game.aiTimer <= 0) {
        const events = [];
        playAiActivation(battle, active, events);
        animateEvents(battle, events);
        game.aiTimer = 0.85;
        if (!battle.over) finishActivation();
        else game.endShown = true;
      }
    }
  }
}
function render() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  const scale = Math.min(w / VIEW_W, h / VIEW_H) * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#14101f'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW_W * scale) / 2, (canvas.height - VIEW_H * scale) / 2);
  game.buttons = [];
  drawBackdrop(ctx, game.time);
  const view = currentView();
  if (game.screen === 'title') {
    drawTitleScreen(ctx, view, game.time, squadPreviewUnits(null), foePreviewUnits());
  } else if (game.screen === 'campaign') {
    drawCampaignScreen(ctx, view, game.campaign, squadPreviewUnits(game.campaign), game.time);
  } else if (game.screen === 'battle' && game.battle) {
    drawTopBar(ctx, game.battle, view, game.time);
    drawBoardScene(ctx, game.battle, view, game.time);
    drawBossBar(ctx, game.battle);
    drawSidePanel(ctx, game.battle, view, game.time);
    drawBottomBar(ctx, game.battle, view);
    if (game.endShown && game.battle.over) drawEndScreen(ctx, view, game.battle.over, game.battle, game.campaign || freshCampaign());
  }
  if (game.help) drawHelpOverlay(ctx, view);
  if (game.paused) drawPauseOverlay(ctx, view);
}
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt); render();
  requestAnimationFrame(frame);
}

// ---------- shot staging + autotest ----------
function applyShotMode() {
  if (!shotMode) return;
  game.campaign = freshCampaign();
  if (shotMode === 'cover' || shotMode === 'forecast') {
    const staged = stageCoverShot(seed);
    game.battle = staged.battle; game.shotView = staged; game.screen = 'battle';
  } else if (shotMode === 'aoe') {
    const staged = stageAoeShot(seed);
    game.battle = staged.battle; game.shotView = staged; game.screen = 'battle';
  } else if (shotMode === 'boss') {
    const staged = stageBossShot(seed);
    game.battle = staged.battle; game.shotView = staged; game.screen = 'battle';
  } else if (shotMode === 'campaign') {
    const staged = stageCampaignShot();
    game.campaign = staged.campaign; game.upgradeChoices = staged.upgradeChoices; game.screen = 'campaign';
  }
  game.time = 1.25; // fixed animation phase for stable screenshots
}
function runAutotest() {
  const results = [];
  for (let missionIndex = 0; missionIndex < MISSIONS.length; missionIndex++) {
    const battle = createBattle(MISSIONS[missionIndex], seed + missionIndex * 101, freshCampaign());
    let activations = 0;
    while (!battle.over && activations < 600) {
      const active = activeUnit(battle);
      if (!active) break;
      playAiActivation(battle, active, []);
      if (!battle.over) endActivation(battle, []);
      activations++;
    }
    results.push({
      mission: missionIndex + 1, result: battle.over || 'unfinished', rounds: battle.round,
      activations, kills: battle.stats.kills, fallen: battle.stats.fallen,
    });
  }
  const report = { autotest: true, seed, missions: results };
  statusEl.textContent = JSON.stringify(report);
  document.title = `AUTOTEST ${JSON.stringify(results.map(r => r.result))}`;
  return report;
}
applyShotMode();
if (params.get('autotest') === '1') runAutotest();
requestAnimationFrame(frame);
