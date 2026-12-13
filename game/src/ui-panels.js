// Reelbound interface: HUD, title, shop, catch log, catch card and day summary.
// Every draw returns its clickable buttons so main.js can route mouse/touch.
import { RARITY, SEASON_DAYS, SPECIES, UPGRADES, VIEW, ZONES } from './config.js';
import { drawFish } from './fish-art.js';
import { currentZone, gearStats, todaysQuota, todaysWeather, zoneUnlocked } from './state.js';

export const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
const INK = '#eaf4fb';
const DIM = '#9db8c9';
const GOLD = '#ffd257';

export function text(ctx, str, x, y, { size = 18, color = INK, align = 'left', bold = false } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.fillStyle = `rgba(8,26,42,${alpha})`;
  ctx.strokeStyle = 'rgba(140,200,230,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function button(ctx, buttons, id, x, y, w, h, label, { primary = false, disabled = false, size = 18 } = {}) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (disabled) { grad.addColorStop(0, '#3a4a57'); grad.addColorStop(1, '#2b3844'); }
  else if (primary) { grad.addColorStop(0, '#ffb84d'); grad.addColorStop(1, '#f28c3c'); }
  else { grad.addColorStop(0, '#1d4a66'); grad.addColorStop(1, '#14354c'); }
  ctx.fillStyle = grad;
  ctx.strokeStyle = primary ? '#ffe1a8' : 'rgba(140,200,230,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size, align: 'center', bold: true,
    color: disabled ? '#7d93a5' : primary ? '#3a2205' : INK,
  });
  ctx.restore();
  if (!disabled) buttons.push({ id, x, y, w, h });
  return { x, y, w, h };
}

const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

// Top bar: day, weather, coins, quota progress, casts, catches counted.
export function drawHud(ctx, save) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,22,36,0.82)';
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.fillStyle = 'rgba(140,200,230,0.35)';
  ctx.fillRect(0, 56, VIEW.width, 2);
  const weather = todaysWeather(save);
  const quota = todaysQuota(save);
  text(ctx, `Day ${save.day} / ${SEASON_DAYS}`, 22, 29, { size: 21, bold: true });
  text(ctx, `${weather.icon} ${weather.label}`, 150, 29, { size: 18, color: DIM });
  // Quota progress — what the day is worth so far.
  const qx = 300, qw = 330;
  text(ctx, `Quota ${save.dayEarned} / ${quota}`, qx, 17, { size: 15, color: DIM, bold: true });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(qx, 30, qw, 14, 7); ctx.fill();
  const frac = Math.min(1, save.dayEarned / quota);
  const qGrad = ctx.createLinearGradient(qx, 0, qx + qw, 0);
  qGrad.addColorStop(0, '#3ecf8e'); qGrad.addColorStop(1, '#ffd257');
  ctx.fillStyle = qGrad;
  if (frac > 0) { ctx.beginPath(); ctx.roundRect(qx, 30, Math.max(14, qw * frac), 14, 7); ctx.fill(); }
  if (save.dayEarned >= quota) text(ctx, '✓ met!', qx + qw + 12, 38, { size: 16, color: '#3ecf8e', bold: true });
  // Casts left as little bobbers.
  text(ctx, 'Casts', 700, 17, { size: 15, color: DIM, bold: true });
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < save.castsLeft ? '#e23b3b' : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(706 + i * 21, 38, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < save.castsLeft ? '#ffffff' : 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.arc(706 + i * 21, 40.5, 7, 0, Math.PI); ctx.fill();
  }
  text(ctx, `🐟 ${save.totalCaught} caught · ${save.totalKg.toFixed(1)} kg`, 940, 29, { size: 18, color: DIM });
  // Coin purse.
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(1168, 28, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a00';
  ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', 1168, 29);
  text(ctx, `${save.coins}`, 1190, 29, { size: 22, bold: true, color: GOLD });
  ctx.restore();
}

// Bottom bar: spot tabs on the left, prompt in the middle, menu buttons right.
export function drawBottomBar(ctx, save, prompt, muted) {
  const buttons = [];
  const y = VIEW.height - 66;
  ctx.save();
  ctx.fillStyle = 'rgba(6,22,36,0.82)';
  ctx.fillRect(0, y, VIEW.width, 66);
  ctx.fillStyle = 'rgba(140,200,230,0.35)';
  ctx.fillRect(0, y, VIEW.width, 2);
  let x = 16;
  for (const zone of ZONES) {
    const unlocked = zoneUnlocked(save, zone);
    const active = save.zone === zone.id;
    const w = 168;
    ctx.fillStyle = active ? '#f28c3c' : unlocked ? '#1d4a66' : '#22313f';
    ctx.strokeStyle = active ? '#ffe1a8' : 'rgba(140,200,230,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y + 10, w, 46, 12); ctx.fill(); ctx.stroke();
    text(ctx, unlocked ? zone.name : `🔒 ${zone.name}`, x + w / 2, y + 26, {
      size: 16, align: 'center', bold: true, color: active ? '#3a2205' : unlocked ? INK : DIM,
    });
    text(ctx, unlocked ? `${save.totalKg.toFixed(0)} kg landed` : zone.needsLight && save.totalKg >= zone.unlockKg ? 'needs boat light' : `${zone.unlockKg} kg to unlock`,
      x + w / 2, y + 45, { size: 12, align: 'center', color: active ? '#6b4210' : DIM });
    if (unlocked) buttons.push({ id: `zone:${zone.id}`, x, y: y + 10, w, h: 46 });
    x += w + 10;
  }
  if (prompt) text(ctx, prompt, 790, y + 33, { size: 19, align: 'center', bold: true, color: '#ffe9b8' });
  button(ctx, buttons, 'shop', 1012, y + 10, 84, 46, '🛒 Shop', { size: 16 });
  button(ctx, buttons, 'log', 1104, y + 10, 84, 46, '📖 Log', { size: 16 });
  button(ctx, buttons, 'mute', 1196, y + 10, 68, 46, muted ? '🔇' : '🔊', { size: 18 });
  ctx.restore();
  return buttons;
}

// The tension duel bar: green safe zone, slack danger left, snap danger right.
export function drawTensionBar(ctx, fight, holding) {
  const { green, snapAt } = fight.gear;
  const x = 340, y = VIEW.height - 118, w = 600, h = 30;
  panel(ctx, x - 16, y - 44, w + 32, 96, 0.78);
  const mood = { calm: 'Steady… hold to reel', surge: '⚠ SURGE — ease off!', dash: '⚠ DASHING — hold in the green!', tired: 'It is tiring — reel hard!' }[fight.mood];
  text(ctx, mood, x + w / 2, y - 24, {
    size: 20, align: 'center', bold: true,
    color: fight.mood === 'surge' || fight.mood === 'dash' ? '#ff9d5c' : fight.mood === 'tired' ? '#3ecf8e' : INK,
  });
  const scale = (v) => x + (Math.min(v, snapAt) / snapAt) * w;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = 'rgba(62,207,142,0.85)';
  ctx.fillRect(scale(green[0]), y, scale(green[1]) - scale(green[0]), h);
  ctx.fillStyle = 'rgba(255,90,60,0.8)';
  ctx.fillRect(scale(snapAt * 0.88), y, x + w - scale(snapAt * 0.88), h);
  ctx.fillStyle = 'rgba(94,200,255,0.7)';
  ctx.fillRect(x, y, scale(12) - x, h);
  text(ctx, 'SLACK', x + 30, y + h / 2, { size: 12, align: 'center', bold: true, color: '#06263d' });
  text(ctx, 'SNAP', x + w - 34, y + h / 2, { size: 12, align: 'center', bold: true, color: '#3d0f06' });
  const tx = scale(fight.tension);
  ctx.fillStyle = holding ? GOLD : '#ffffff';
  ctx.strokeStyle = '#10202f'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(tx, y - 7); ctx.lineTo(tx + 11, y + h / 2); ctx.lineTo(tx, y + h + 7); ctx.lineTo(tx - 11, y + h / 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Distance-to-boat progress under the bar.
  text(ctx, `${fight.species.name} · ${Math.max(0, Math.round(fight.distance))} m out${fight.phase === 2 ? ' · ENRAGED' : ''}`,
    x + w / 2, y + h + 17, { size: 15, align: 'center', color: DIM, bold: true });
}

export function drawCastMeter(ctx, power, aimDeg) {
  const x = 92, y = 430, w = 26, h = 210;
  panel(ctx, x - 14, y - 44, w + 28, h + 66, 0.78);
  text(ctx, 'POWER', x + w / 2, y - 26, { size: 13, align: 'center', bold: true, color: DIM });
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  // Hot ring band: land the cast here for rare-odds boost.
  ctx.fillStyle = 'rgba(255,210,87,0.85)';
  ctx.fillRect(x, y + h * (1 - 0.82), w, h * (0.82 - 0.64));
  text(ctx, '★', x + w / 2, y + h * (1 - 0.73), { size: 15, align: 'center', color: '#5a3d00', bold: true });
  const fill = h * Math.min(1, power / 100);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#3ecf8e'); grad.addColorStop(0.65, '#ffd257'); grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y + h - fill, w, fill, 8); ctx.fill();
  text(ctx, `${Math.round(aimDeg)}°`, x + w / 2, y + h + 18, { size: 14, align: 'center', color: DIM, bold: true });
}

export function drawTitle(ctx, save, t) {
  const buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,28,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  text(ctx, 'REELBOUND', cx, 168, { size: 96, align: 'center', bold: true, color: '#ffffff' });
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  text(ctx, 'a deep-sea fishing roguelite · seven days, three waters, one legend', cx, 224, { size: 21, align: 'center', color: '#cfe8f5' });
  panel(ctx, cx - 330, 262, 660, 196, 0.88);
  const lines = [
    ['🎯  Aim with mouse / ← →, hold SPACE to charge, release to cast.', INK],
    ['★  Land in the golden power band for a hot spot — rarer fish notice.', GOLD],
    ['!  When the bobber dives, tap fast to hook. Then hold to reel,', INK],
    ['     release through surges, and keep the needle in the green.', INK],
    ['🛒  Sell the day, upgrade rod · line · lure · light, meet each quota.', INK],
  ];
  lines.forEach(([line, color], i) => text(ctx, line, cx - 300, 300 + i * 34, { size: 18, color }));
  const continuing = save.totalCaught > 0 || save.day > 1 || save.coins !== 25;
  button(ctx, buttons, 'start', cx - 170, 492, 340, 62,
    save.seasonDone ? '▶  New season' : continuing ? `▶  Continue — Day ${save.day}` : '▶  Start fishing',
    { primary: true, size: 24 });
  button(ctx, buttons, 'shop', cx - 260, 572, 160, 48, '🛒 Shop');
  button(ctx, buttons, 'log', cx - 84, 572, 160, 48, '📖 Catch log');
  button(ctx, buttons, 'reset', cx + 92, 572, 168, 48, '↺ New season');
  if (continuing) {
    text(ctx, `${save.totalCaught} fish landed · ${save.totalKg.toFixed(1)} kg · best ${save.bestKg.toFixed(1)} kg · ${save.coins} coins`,
      cx, 656, { size: 17, align: 'center', color: DIM });
  }
  text(ctx, 'Space / mouse / touch — everything plays one-handed', cx, 700 + Math.sin(t * 2) * 3, { size: 15, align: 'center', color: DIM });
  ctx.restore();
  return buttons;
}

export function drawCatchCard(ctx, save, catchInfo, t) {
  const buttons = [];
  const { species: sp, kg, payout, isNew } = catchInfo;
  const rarity = RARITY[sp.rarity];
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,28,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2, cy = 356;
  panel(ctx, cx - 300, cy - 218, 600, 436, 0.94);
  text(ctx, sp.rarity === 'legendary' ? '👑 LEGENDARY CATCH!' : 'Caught!', cx, cy - 178, {
    size: 30, align: 'center', bold: true, color: rarity.color,
  });
  if (isNew) {
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.roundRect(cx + 168, cy - 200, 104, 34, 9); ctx.fill();
    text(ctx, 'NEW!', cx + 220, cy - 182, { size: 18, align: 'center', bold: true, color: '#ffffff' });
  }
  // The fish itself, leaping in the card with a splash ring.
  const leap = Math.sin(t * 3.2) * 10;
  ctx.strokeStyle = 'rgba(140,210,240,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy - 6, 190, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy - 50 + leap);
  ctx.rotate(-0.14 + Math.sin(t * 3.2) * 0.07);
  drawFish(ctx, sp, 0, 0, 258, 1, t, { struggle: true });
  ctx.restore();
  text(ctx, sp.name, cx, cy + 42, { size: 36, align: 'center', bold: true });
  text(ctx, `${stars(rarity.stars)}  ${rarity.label}`, cx, cy + 80, { size: 19, align: 'center', color: rarity.color, bold: true });
  text(ctx, `“${sp.blurb}”`, cx, cy + 110, { size: 16, align: 'center', color: DIM });
  text(ctx, `${kg.toFixed(1)} kg`, cx - 130, cy + 152, { size: 26, align: 'center', bold: true });
  text(ctx, `+${payout} coins`, cx + 130, cy + 152, { size: 26, align: 'center', bold: true, color: GOLD });
  text(ctx, `Day ${save.day}: ${save.dayEarned} / ${todaysQuota(save)} quota · ${save.castsLeft} casts left`,
    cx, cy + 186, { size: 15, align: 'center', color: DIM });
  button(ctx, buttons, 'keep', cx - 262, cy + 232, 250, 54, save.castsLeft > 0 ? '🎣 Keep fishing' : '🌅 End the day', { primary: true, size: 20 });
  button(ctx, buttons, 'shop', cx + 12, cy + 232, 250, 54, '🛒 Visit shop', { size: 20 });
  ctx.restore();
  return buttons;
}

export function drawShop(ctx, save) {
  const buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 190, y = 92, w = 900, h = 600;
  panel(ctx, x, y, w, h, 0.96);
  text(ctx, '🛒  Tackle Shop', x + 36, y + 44, { size: 34, bold: true });
  text(ctx, `Day ${save.day} takings: ${save.dayEarned} / ${todaysQuota(save)} quota`, x + 36, y + 82, { size: 17, color: DIM });
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x + w - 150, y + 44, 14, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${save.coins} coins`, x + w - 126, y + 44, { size: 24, bold: true, color: GOLD });
  UPGRADES.forEach((track, i) => {
    const rowY = y + 116 + i * 112;
    const level = save.gear[track.id];
    const current = track.tiers[level];
    const next = track.tiers[level + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(x + 28, rowY, w - 56, 98, 14); ctx.fill();
    text(ctx, `${track.icon} ${track.name}`, x + 52, rowY + 30, { size: 21, bold: true });
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= level ? GOLD : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x + 250 + p * 26, rowY + 30, 8, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, current.name, x + 52, rowY + 62, { size: 18, color: '#cfe8f5', bold: true });
    text(ctx, current.note, x + 52, rowY + 84, { size: 15, color: DIM });
    if (next) {
      text(ctx, `→ ${next.name}`, x + 430, rowY + 62, { size: 16, color: '#cfe8f5', bold: true });
      text(ctx, next.note, x + 430, rowY + 84, { size: 15, color: DIM });
      button(ctx, buttons, `buy:${track.id}`, x + w - 228, rowY + 22, 176, 54,
        `Buy · ${next.cost}¢`, { primary: save.coins >= next.cost, disabled: save.coins < next.cost, size: 19 });
    } else {
      text(ctx, '★ MAXED', x + w - 140, rowY + 49, { size: 20, align: 'center', bold: true, color: GOLD });
    }
  });
  button(ctx, buttons, 'close', x + w / 2 - 110, y + h - 24, 220, 52, 'Back to the water', { primary: true, size: 18 });
  ctx.restore();
  return buttons;
}

export function drawLog(ctx, save, t) {
  const buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 110, y = 78, w = 1060, h = 628;
  panel(ctx, x, y, w, h, 0.96);
  const found = SPECIES.filter((sp) => save.log[sp.id]).length;
  text(ctx, '📖  Catch Log', x + 36, y + 42, { size: 34, bold: true });
  text(ctx, `${found} / ${SPECIES.length} species · ${save.totalCaught} fish · ${save.totalKg.toFixed(1)} kg all-time · today ${save.dayEarned}¢ of ${todaysQuota(save)}¢ quota`,
    x + 36, y + 78, { size: 17, color: DIM });
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const cx = x + 28 + col * 256, cy = y + 102 + row * 152, cw = 242, ch = 140;
    const entry = save.log[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = entry ? RARITY[sp.rarity].color : 'rgba(140,200,230,0.18)';
    ctx.lineWidth = entry ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 14); ctx.fill(); ctx.stroke();
    drawFish(ctx, sp, cx + cw / 2, cy + 52, 128, 1, t + i, entry ? {} : { silhouette: true });
    if (entry) {
      text(ctx, sp.name, cx + cw / 2, cy + 96, { size: 17, align: 'center', bold: true });
      text(ctx, `${stars(RARITY[sp.rarity].stars)} ×${entry.count} · best ${entry.bestKg.toFixed(1)} kg · ${entry.earned}¢`,
        cx + cw / 2, cy + 120, { size: 13.5, align: 'center', color: DIM });
    } else {
      text(ctx, '???', cx + cw / 2, cy + 96, { size: 17, align: 'center', bold: true, color: DIM });
      text(ctx, `${ZONES.find((z) => z.id === sp.zone).name} · ${RARITY[sp.rarity].label}`,
        cx + cw / 2, cy + 120, { size: 13.5, align: 'center', color: DIM });
    }
  });
  button(ctx, buttons, 'close', x + w / 2 - 110, y + h - 22, 220, 52, 'Back to the water', { primary: true, size: 18 });
  ctx.restore();
  return buttons;
}

export function drawDaySummary(ctx, save, summary) {
  const buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,28,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  panel(ctx, cx - 320, 150, 640, 470, 0.96);
  const title = save.seasonDone
    ? (save.won ? '🏆 Season complete!' : '🌧 Quota missed')
    : `🌅 Day ${summary.day} done`;
  text(ctx, title, cx, 212, { size: 38, align: 'center', bold: true, color: summary.met ? GOLD : '#ff9d5c' });
  const rows = [
    ['Day takings', `${summary.earned}¢`],
    ['Quota', `${summary.quota}¢  ${summary.met ? '✓ met' : '✗ missed'}`],
    ['Quota bonus', summary.bonus ? `+${summary.bonus}¢` : '—'],
    ['Coin purse', `${save.coins}¢`],
    ['Fish landed (season)', `${save.totalCaught} · ${save.totalKg.toFixed(1)} kg`],
    ['Best fish', `${save.bestKg.toFixed(1)} kg`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, cx - 250, 276 + i * 42, { size: 19, color: DIM });
    text(ctx, value, cx + 250, 276 + i * 42, { size: 19, align: 'right', bold: true });
  });
  const note = save.seasonDone
    ? (save.won ? 'Seven quotas met. The Crown Leviathan salutes you.' : 'The harbour master shakes his head. Fish again?')
    : `Tomorrow: ${todaysWeather({ ...save, day: save.day }).label} weather, quota ${todaysQuota(save)}¢. Spend tonight's coins wisely.`;
  text(ctx, note, cx, 540, { size: 16.5, align: 'center', color: DIM });
  if (save.seasonDone) {
    button(ctx, buttons, 'restart', cx - 262, 640, 250, 56, '↺ New season', { primary: true, size: 20 });
    button(ctx, buttons, 'log', cx + 12, 640, 250, 56, '📖 Catch log', { size: 20 });
  } else {
    button(ctx, buttons, 'next-day', cx - 262, 640, 250, 56, `▶ Day ${save.day}`, { primary: true, size: 20 });
    button(ctx, buttons, 'shop', cx + 12, 640, 250, 56, '🛒 Night shop', { size: 20 });
  }
  ctx.restore();
  return buttons;
}

export function drawToast(ctx, toast, t) {
  if (!toast || t > toast.until) return;
  const alpha = Math.min(1, (toast.until - t) / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, VIEW.width / 2 - 300, 74, 600, 52, 0.9);
  text(ctx, toast.msg, VIEW.width / 2, 101, { size: 20, align: 'center', bold: true, color: toast.color || INK });
  ctx.restore();
}

export function drawPause(ctx) {
  const buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,28,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  panel(ctx, cx - 210, 240, 420, 320, 0.96);
  text(ctx, '⏸ Paused', cx, 300, { size: 36, align: 'center', bold: true });
  button(ctx, buttons, 'resume', cx - 140, 344, 280, 54, '▶ Resume', { primary: true, size: 20 });
  button(ctx, buttons, 'shop', cx - 140, 412, 280, 54, '🛒 Shop', { size: 20 });
  button(ctx, buttons, 'title', cx - 140, 480, 280, 54, '⌂ Title', { size: 20 });
  ctx.restore();
  return buttons;
}

export { currentZone, gearStats };
