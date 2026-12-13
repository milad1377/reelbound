// Reelbound main: game state machine, input, the frame loop, and wiring
// between scenery, fish art, fight logic, panels and synthesized sound.
import { CASTS_PER_DAY, VIEW, speciesById } from './config.js';
import { biteDelay, createFight, fishScreenPos, pickSpecies, rollWeight, updateFight } from './fight.js';
import { drawFish, fishSizeFor } from './fish-art.js';
import { Particles, drawBoatAndAngler, drawBobber, drawLine, drawSky, drawWater, rodTip } from './render-water.js';
import { currentZone, gearStats, loadSave, persistSave, recordCatch, closeDay, buyUpgrade, todaysWeather, wipeSave, zoneUnlocked } from './state.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';
import * as ui from './ui-panels.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const store = window.localStorage;

const G = {
  save: loadSave(store),
  screen: 'title',        // title | play | shop | log | summary | paused
  returnTo: 'title',
  phase: 'idle',          // idle | charging | casting | waiting | bite | fight | caught | message
  t: 0,
  aimDeg: 42, power: 0, powerDir: 1, holding: false,
  bobber: null, castInfo: null,
  waitT: 0, biteAt: 0, nibbles: [], biteWindow: 0, pendingFish: null,
  fight: null, catchInfo: null, summary: null,
  message: null, messageT: 0, toast: null,
  shake: 0, reelClickT: 0, buttons: [],
  particles: new Particles(),
  ambient: [],
};
window.__reelbound = G; // handy for play-testing; harmless in production

function announce(msg) { statusEl.textContent = msg; }
function toast(msg, color) { G.toast = { msg, color, until: G.t + 3.2 }; announce(msg); }
function save() { persistSave(store, G.save); }

function seedAmbient() {
  G.ambient = [];
  const zoneSpecies = ['glass-minnow', 'ember-perch', 'coral-snapper', 'prism-trout', 'void-koi', 'lantern-eel'];
  for (let i = 0; i < 8; i++) {
    G.ambient.push({
      sp: speciesById(zoneSpecies[i % zoneSpecies.length]),
      x: 380 + Math.random() * 820, y: VIEW.waterY + 130 + Math.random() * 330,
      dir: i % 2 ? 1 : -1, speed: 22 + Math.random() * 38, size: 52 + Math.random() * 52,
    });
  }
}
seedAmbient();

const dayFrac = () => 0.06 + (1 - G.save.castsLeft / CASTS_PER_DAY) * 0.88;
const weather = () => todaysWeather(G.save);
const gear = () => gearStats(G.save);

// ---------- flow ----------
function startFishing() {
  ensureAudio();
  if (G.save.seasonDone) { G.save = wipeSave(store); }
  G.screen = 'play';
  G.phase = 'idle';
  announce(`Day ${G.save.day}. Hold to charge your cast.`);
}

function beginCharge() {
  if (G.save.castsLeft <= 0) { endDay(); return; }
  G.phase = 'charging';
  G.power = 0; G.powerDir = 1;
}

function releaseCast() {
  const power = G.power;
  const hotRing = power >= 64 && power <= 82;
  G.save.castsLeft -= 1;
  save();
  const tip = rodTip(0, -G.aimDeg * Math.PI / 180);
  const speed = 330 + power * 6.4;
  const ang = -G.aimDeg * Math.PI / 180;
  G.bobber = { x: tip.x, y: tip.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed };
  G.castInfo = { power, hotRing };
  G.phase = 'casting';
  sfx.cast();
}

function bobberLands() {
  const zone = currentZone(G.save);
  G.phase = 'waiting';
  G.waitT = 0;
  const g = gear();
  G.biteAt = biteDelay({ biteSpeed: g.biteSpeed, weatherBite: weather().bite, light: g.light, zoneId: zone.id });
  G.nibbles = [G.biteAt * 0.38, G.biteAt * 0.68, G.biteAt * 0.88].filter(() => Math.random() < 0.85);
  G.particles.splash(G.bobber.x, VIEW.waterY, 22, 0.9);
  G.particles.bubbles(G.bobber.x, VIEW.waterY + 40, 7);
  sfx.splash();
  if (G.castInfo.hotRing) toast('★ Hot spot! Rarer fish are circling…', '#ffd257');
}

function startBite() {
  const g = gear();
  const sp = pickSpecies(G.save.zone, {
    rareBoost: g.rareBoost, weatherRare: weather().rare, hotRing: G.castInfo.hotRing,
  });
  G.pendingFish = { sp, kg: rollWeight(sp) };
  G.phase = 'bite';
  G.biteWindow = sp.rarity === 'legendary' ? 0.62 : sp.rarity === 'epic' ? 0.74 : 0.92;
  G.particles.splash(G.bobber.x, VIEW.waterY, 30, 1.15);
  sfx.bite();
  announce('Bite! Tap now to hook it!');
}

function hookFish() {
  const { sp, kg } = G.pendingFish;
  G.fight = createFight(sp, kg, gear(), weather());
  G.phase = 'fight';
  sfx.hook();
  G.particles.splash(G.bobber.x, VIEW.waterY, 36, 1.3);
  toast(`${sp.name} on the line!`, '#ffe9b8');
}

function resolveFight(outcome) {
  const fight = G.fight;
  const pos = fishScreenPos(fight, VIEW, G.t);
  if (outcome === 'caught') {
    const isNew = !G.save.log[fight.species.id];
    const payout = recordCatch(G.save, fight.species, fight.kg);
    G.catchInfo = { species: fight.species, kg: fight.kg, payout, isNew };
    G.phase = 'caught';
    G.particles.splash(300, VIEW.waterY, 46, 1.5);
    G.particles.sparkles(340, VIEW.waterY - 90, 30);
    sfx.fanfare(fight.species.rarity === 'legendary');
    sfx.coin();
    announce(`Caught a ${fight.species.name}, ${fight.kg} kilograms, worth ${payout} coins.`);
  } else {
    G.particles.splash(pos.x, VIEW.waterY, 34, 1.25);
    if (outcome === 'snapped') { sfx.snap(); G.shake = 0.55; showMessage('💥 The line snapped!', 'Ease off through surges — watch the needle.'); }
    else { sfx.escape(); showMessage('🐟 It slipped the hook…', 'Too much slack. Keep some tension on.'); }
  }
  G.fight = null;
  G.bobber = null;
  save();
}

function showMessage(title, sub) {
  G.phase = 'message';
  G.message = { title, sub };
  G.messageT = 1.7;
  announce(title);
}

function backToIdleOrDayEnd() {
  if (G.save.castsLeft <= 0) endDay();
  else { G.phase = 'idle'; }
}

function endDay() {
  G.summary = closeDay(G.save);
  G.screen = 'summary';
  G.phase = 'idle';
  save();
  sfx.dayEnd(G.summary.met);
  announce(G.summary.met ? `Quota met: ${G.summary.earned} coins.` : `Quota missed: ${G.summary.earned} of ${G.summary.quota}.`);
}

// ---------- updates ----------
function update(dt) {
  G.t += dt;
  G.particles.update(dt);
  G.shake = Math.max(0, G.shake - dt * 1.6);
  for (const a of G.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > VIEW.width + 140) { a.x = -140; }
    if (a.x < -140) { a.x = VIEW.width + 140; }
  }
  if (G.screen !== 'play') return;

  if (G.phase === 'charging') {
    G.power += G.powerDir * dt * 118;
    if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'casting' && G.bobber) {
    const b = G.bobber;
    b.vy += 780 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= VIEW.waterY + 4 && b.vy > 0) { b.y = VIEW.waterY + 4; bobberLands(); }
    if (b.x > VIEW.width - 30) { b.x = VIEW.width - 30; b.y = VIEW.waterY + 4; bobberLands(); }
  } else if (G.phase === 'waiting') {
    G.waitT += dt;
    while (G.nibbles.length && G.waitT >= G.nibbles[0]) {
      G.nibbles.shift();
      G.particles.splash(G.bobber.x, VIEW.waterY, 6, 0.45);
      sfx.nibble();
    }
    if (G.waitT >= G.biteAt) startBite();
  } else if (G.phase === 'bite') {
    G.biteWindow -= dt;
    if (Math.random() < dt * 14) G.particles.splash(G.bobber.x, VIEW.waterY, 5, 0.6);
    if (G.biteWindow <= 0) {
      sfx.escape();
      showMessage('…it got away.', 'Tap the instant the bobber dives.');
      G.bobber = null;
    }
  } else if (G.phase === 'fight' && G.fight) {
    updateFight(G.fight, dt, G.holding);
    const pos = fishScreenPos(G.fight, VIEW, G.t);
    if (G.holding) {
      G.reelClickT -= dt;
      if (G.reelClickT <= 0) { sfx.reel(); G.reelClickT = 0.09; }
      if (G.fight.tension > 82 && Math.random() < dt * 6) sfx.strain();
    }
    if (pos.y < VIEW.waterY + 70 && Math.random() < dt * 18) {
      G.particles.splash(pos.x, VIEW.waterY, 7, 0.8);
    }
    if (Math.random() < dt * 5) G.particles.bubbles(pos.x, pos.y, 2);
    for (const ev of G.fight.events) {
      if (ev === 'surge' || ev === 'dash') { G.shake = Math.max(G.shake, 0.32); sfx.strain(); }
      if (ev === 'phase2') { G.shake = 0.7; toast('👑 The Leviathan ENRAGES!', '#ffd257'); sfx.strain(); }
    }
    if (G.fight.outcome) resolveFight(G.fight.outcome);
  } else if (G.phase === 'message') {
    G.messageT -= dt;
    if (G.messageT <= 0) backToIdleOrDayEnd();
  }
}

// ---------- rendering ----------
function drawScene() {
  const zone = currentZone(G.save);
  const w = weather();
  const bend = G.phase === 'fight' && G.fight ? G.fight.tension : G.phase === 'charging' ? 18 : 6;
  const aim = -G.aimDeg * Math.PI / 180;
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake * 22, (Math.random() - 0.5) * G.shake * 16);
  }
  drawSky(ctx, zone, dayFrac(), G.t, w);
  drawWater(ctx, zone, G.t, w, gear().light);
  // Ambient fish drift behind the action.
  for (const a of G.ambient) {
    drawFish(ctx, a.sp, a.x, a.y + Math.sin(G.t * 1.4 + a.x * 0.01) * 9, a.size, a.dir, G.t, { alpha: 0.22 });
  }
  // Hot-ring marker while charging: where a golden-band cast would land.
  if (G.phase === 'charging' || G.phase === 'idle') {
    const tip0 = rodTip(0, aim);
    const speed = 330 + 73 * 6.4;
    let hx = tip0.x, hy = tip0.y, hvx = Math.cos(aim) * speed, hvy = Math.sin(aim) * speed;
    for (let i = 0; i < 240 && hy < VIEW.waterY; i++) { hvy += 780 / 60; hx += hvx / 60; hy += hvy / 60; }
    ctx.save();
    ctx.strokeStyle = 'rgba(255,210,87,0.8)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.ellipse(hx, VIEW.waterY + 6, 64, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ui.text(ctx, '★ hot spot', hx, VIEW.waterY + 32, { size: 14, align: 'center', color: '#ffe9b8', bold: true });
    ctx.restore();
  }
  const tip = drawBoatAndAngler(ctx, G.t, bend, aim, gear().light);

  if (G.phase === 'casting' && G.bobber) {
    drawLine(ctx, tip, G.bobber, 14, G.t);
    drawBobber(ctx, G.bobber.x, G.bobber.y, G.t, 0);
  } else if ((G.phase === 'waiting' || G.phase === 'bite') && G.bobber) {
    drawLine(ctx, tip, { x: G.bobber.x, y: VIEW.waterY + 2 }, G.phase === 'bite' ? 55 : 16, G.t);
    drawBobber(ctx, G.bobber.x, VIEW.waterY + 2, G.t, G.phase === 'bite' ? 1 : 0);
    if (G.phase === 'bite') {
      ui.text(ctx, 'TAP TO HOOK!', G.bobber.x, VIEW.waterY - 92, { size: 30, align: 'center', bold: true, color: '#ffd257' });
    }
  } else if (G.phase === 'fight' && G.fight) {
    const pos = fishScreenPos(G.fight, VIEW, G.t);
    const sp = G.fight.species;
    const size = fishSizeFor(sp, G.fight.kg);
    // The hooked fish, thrashing on the line; near the boat it breaks surface.
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(Math.sin(G.t * 5.2) * 0.16 - 0.1);
    drawFish(ctx, sp, 0, 0, size, -1, G.t, { struggle: true });
    ctx.restore();
    const mouth = { x: pos.x - size * 0.56, y: pos.y - 8 };
    drawLine(ctx, tip, mouth, G.fight.tension, G.t);
    if (pos.y < VIEW.waterY + 60) {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(pos.x, VIEW.waterY + 6, size * 0.62, 14, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (G.phase === 'caught' && G.catchInfo) {
    // The landed fish flops in the boat while the card is up.
    drawFish(ctx, G.catchInfo.species, 300, VIEW.waterY - 34 + Math.abs(Math.sin(G.t * 6)) * -14,
      Math.min(150, fishSizeFor(G.catchInfo.species, G.catchInfo.kg)), 1, G.t, { struggle: true });
  }
  G.particles.draw(ctx);
  ctx.restore();
}

function promptForPhase() {
  switch (G.phase) {
    case 'idle': return G.save.castsLeft > 0 ? 'Hold SPACE / mouse to charge your cast' : 'Out of casts — day over';
    case 'charging': return 'Release in the golden band ★';
    case 'casting': return '…';
    case 'waiting': return 'Wait for the dive…';
    case 'bite': return 'TAP TO HOOK!';
    case 'fight': return G.holding ? 'Reeling… watch the needle' : 'Hold to reel!';
    default: return '';
  }
}

function draw() {
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOffX, viewOffY);
  ctx.fillStyle = '#06121f';
  ctx.fillRect(-viewOffX / viewScale, -viewOffY / viewScale, canvas.width / viewScale, canvas.height / viewScale);
  drawScene();
  G.buttons = [];
  if (G.screen === 'title') {
    G.buttons = ui.drawTitle(ctx, G.save, G.t);
  } else {
    ui.drawHud(ctx, G.save);
    if (G.screen === 'play') {
      G.buttons = ui.drawBottomBar(ctx, G.save, promptForPhase(), isMuted());
      if (G.phase === 'charging') ui.drawCastMeter(ctx, G.power, G.aimDeg);
      if (G.phase === 'fight' && G.fight) ui.drawTensionBar(ctx, G.fight, G.holding);
      if (G.phase === 'caught' && G.catchInfo) G.buttons = [...G.buttons, ...ui.drawCatchCard(ctx, G.save, G.catchInfo, G.t)];
      if (G.phase === 'message' && G.message) {
        ui.panel(ctx, VIEW.width / 2 - 320, 300, 640, 130, 0.9);
        ui.text(ctx, G.message.title, VIEW.width / 2, 344, { size: 34, align: 'center', bold: true });
        ui.text(ctx, G.message.sub, VIEW.width / 2, 390, { size: 18, align: 'center', color: '#9db8c9' });
      }
    } else if (G.screen === 'shop') {
      G.buttons = ui.drawShop(ctx, G.save);
    } else if (G.screen === 'log') {
      G.buttons = ui.drawLog(ctx, G.save, G.t);
    } else if (G.screen === 'summary') {
      G.buttons = ui.drawDaySummary(ctx, G.save, G.summary);
    } else if (G.screen === 'paused') {
      G.buttons = ui.drawPause(ctx);
    }
  }
  ui.drawToast(ctx, G.toast, G.t);
}

// ---------- input ----------
function pressAction() {
  ensureAudio();
  if (G.screen !== 'play') return;
  if (G.phase === 'idle') beginCharge();
  else if (G.phase === 'bite') hookFish();
  else if (G.phase === 'waiting') { /* patience — nibbles are not bites */ }
}

function releaseAction() {
  if (G.screen !== 'play') return;
  if (G.phase === 'charging') releaseCast();
}

function handleButton(id) {
  ensureAudio();
  if (id === 'start') startFishing();
  else if (id === 'reset' || id === 'restart') { G.save = wipeSave(store); G.screen = 'play'; G.phase = 'idle'; toast('New season — Day 1. Tight lines!', '#ffe9b8'); }
  else if (id === 'shop') { G.returnTo = G.screen === 'summary' ? 'summary' : G.screen; G.screen = 'shop'; }
  else if (id === 'log') { G.returnTo = G.screen; G.screen = 'log'; }
  else if (id === 'close') { G.screen = G.returnTo === 'title' ? 'title' : G.returnTo === 'summary' ? 'summary' : 'play'; }
  else if (id === 'keep') { G.catchInfo = null; backToIdleOrDayEnd(); }
  else if (id === 'next-day') { G.screen = 'play'; G.phase = 'idle'; toast(`Day ${G.save.day} — ${weather().label}. ${weather().note}`, '#ffe9b8'); }
  else if (id === 'resume') G.screen = 'play';
  else if (id === 'title') G.screen = 'title';
  else if (id === 'mute') toast(toggleMute() ? 'Sound off' : 'Sound on');
  else if (id.startsWith('zone:')) {
    const zoneId = id.slice(5);
    if (G.phase === 'idle' || G.phase === 'caught') {
      G.save.zone = zoneId;
      save();
      seedAmbient();
      toast(`Now fishing: ${currentZone(G.save).name}. ${currentZone(G.save).hint}`, '#cfe8f5');
    }
  } else if (id.startsWith('buy:')) {
    if (buyUpgrade(G.save, id.slice(4))) { sfx.buy(); save(); toast('Gear upgraded!', '#3ecf8e'); }
    else sfx.denied();
  }
}

let viewScale = 1, viewOffX = 0, viewOffY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewOffX = (canvas.width - VIEW.width * viewScale) / 2;
  viewOffY = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - viewOffX) / viewScale, y: (py - viewOffY) / viewScale };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  const hit = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  G.holding = true;
  pressAction();
});
window.addEventListener('pointerup', () => { G.holding = false; releaseAction(); });
canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  if (G.screen === 'play' && (G.phase === 'idle' || G.phase === 'charging')) {
    G.aimDeg = Math.max(24, Math.min(64, 24 + (p.x / VIEW.width) * 40));
  }
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (G.screen === 'title') { startFishing(); return; }
    if (G.phase === 'caught') { handleButton('keep'); return; }
    G.holding = true;
    pressAction();
  } else if (key === 'arrowleft') G.aimDeg = Math.max(24, G.aimDeg - 3);
  else if (key === 'arrowright') G.aimDeg = Math.min(64, G.aimDeg + 3);
  else if (key === 'p' || key === 'escape') {
    if (G.screen === 'play') G.screen = 'paused';
    else if (G.screen === 'paused') G.screen = 'play';
    else if (G.screen === 'shop' || G.screen === 'log') handleButton('close');
  } else if (key === 'm') handleButton('mute');
  else if (key === 's' && (G.screen === 'play' || G.screen === 'title')) handleButton('shop');
  else if (key === 'l' && (G.screen === 'play' || G.screen === 'title')) handleButton('log');
  else if (key === '1' || key === '2' || key === '3') {
    handleButton(`zone:${['shallows', 'reef', 'abyss'][Number(key) - 1]}`);
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') { G.holding = false; releaseAction(); }
});

// Screenshot staging (?shot=cover|fight|catch|shop) poses real game states.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) stageShot(shotName, G, { createFight, gearStats, speciesById });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
