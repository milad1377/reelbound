// Reelbound scenery: layered sky, hills, water, reef silhouettes, the boat and
// angler, plus the particle system (splashes, bubbles, spray, coin sparkles).
import { VIEW } from './config.js';

export const BOAT_X = 215;
export const ROD_BASE = { x: BOAT_X + 38, y: VIEW.waterY - 96 };

// Rod tip bends toward the fish as tension climbs — the line tells the story.
export function rodTip(bend = 0, aimAngle = -0.5) {
  const len = 235;
  const droop = Math.min(1, bend / 110) * 0.85;
  const angle = aimAngle + droop;
  return { x: ROD_BASE.x + Math.cos(angle) * len, y: ROD_BASE.y + Math.sin(angle) * len };
}

function lerpColor(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * f)).join(',')})`;
}

// dayFrac 0 = dawn, 0.5 = noon, 1 = dusk. The sky warms as the day burns down.
export function drawSky(ctx, zone, dayFrac, t, weather) {
  const dusk = Math.max(0, (dayFrac - 0.55) / 0.45);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, lerpColor(zone.sky[0], '#3a2b5e', dusk * 0.75));
  grad.addColorStop(1, lerpColor(zone.sky[1], '#f28c5a', dusk * 0.8));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.waterY + 2);
  // Sun arcs across; in the Abyss it is a pale moon instead.
  const sunX = 180 + dayFrac * 900;
  const sunY = VIEW.waterY - 60 - Math.sin(Math.min(1, dayFrac) * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  const abyss = zone.id === 'abyss';
  glow.addColorStop(0, abyss ? 'rgba(220,228,255,0.85)' : 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, abyss ? 'rgba(180,195,255,0.35)' : 'rgba(255,205,110,0.45)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = abyss ? '#e6ebff' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, abyss ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  if (abyss) { // stars over the night water
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % VIEW.width, sy = (i * 97) % (VIEW.waterY - 60);
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Clouds drift; stormy weather darkens and speeds them.
  const storm = weather.label === 'Stormy';
  ctx.fillStyle = storm ? 'rgba(52,60,82,0.85)' : 'rgba(255,255,255,0.75)';
  const speed = storm ? 26 : weather.label === 'Windy' ? 15 : 7;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * speed) % (VIEW.width + 320)) - 160;
    const cy = 42 + (i % 3) * 44;
    const s = 0.8 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills, then nearer headland — two parallax layers.
  hillLayer(ctx, zone.hill, 0.45, VIEW.waterY - 66, 46, 0.004, t * 1.2);
  hillLayer(ctx, zone.hill, 0.8, VIEW.waterY - 26, 34, 0.007, t * 2.4);
}

function hillLayer(ctx, color, alpha, baseY, amp, freq, drift) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 2);
  for (let x = 0; x <= VIEW.width; x += 16) {
    ctx.lineTo(x, baseY - Math.abs(Math.sin(x * freq + drift * 0.01)) * amp - Math.sin(x * freq * 2.7) * amp * 0.3);
  }
  ctx.lineTo(VIEW.width, VIEW.waterY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawWater(ctx, zone, t, weather, lightLevel = 0) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  grad.addColorStop(0, zone.water[0]);
  grad.addColorStop(0.55, zone.water[1]);
  grad.addColorStop(1, zone.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);
  // Sun/moon glitter path on the surface.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 46; i++) {
    const y = VIEW.waterY + 8 + i * 4.6;
    const w = 26 + i * 3.4 + Math.sin(t * 2.4 + i * 1.7) * 16;
    ctx.fillRect(700 - w / 2 + Math.sin(i * 2.3) * 30, y, w, 2.2);
  }
  ctx.restore();
  // God rays slanting into the deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 340 + i * 190 + Math.sin(t * 0.35 + i * 2) * 26;
    const ray = ctx.createLinearGradient(x, VIEW.waterY, x - 130, VIEW.height);
    ray.addColorStop(0, zone.id === 'abyss' ? 'rgba(120,160,255,0.10)' : 'rgba(255,246,200,0.13)');
    ray.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY);
    ctx.lineTo(x + 74, VIEW.waterY);
    ctx.lineTo(x - 56, VIEW.height);
    ctx.lineTo(x - 170, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawSeabed(ctx, zone, t);
  // Boat light cone in the Abyss.
  if (lightLevel > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createRadialGradient(BOAT_X + 60, VIEW.waterY + 30, 10, BOAT_X + 60, VIEW.waterY + 30, 340 + lightLevel * 90);
    cone.addColorStop(0, 'rgba(255,226,150,0.30)');
    cone.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = cone;
    ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);
    ctx.restore();
  }
  // Surface wave line, choppier in bad weather.
  const chop = weather.label === 'Stormy' ? 7 : weather.label === 'Windy' ? 4.5 : 2.4;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 10) {
    const y = VIEW.waterY + Math.sin(x * 0.018 + t * 2.6) * chop + Math.sin(x * 0.045 - t * 3.7) * chop * 0.45;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Drifting foam flecks.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 211 + t * (weather.label === 'Calm' ? 12 : 34)) % VIEW.width;
    const y = VIEW.waterY + 12 + (i % 5) * 17 + Math.sin(t * 2 + i) * 3;
    ctx.beginPath(); ctx.ellipse(x, y, 9 + (i % 3) * 5, 2, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSeabed(ctx, zone, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,20,36,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 24) {
    ctx.lineTo(x, VIEW.height - 34 - Math.sin(x * 0.006 + 2) * 26 - Math.sin(x * 0.02) * 8);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  if (zone.id === 'reef') { // coral branches + anemone dots
    for (let i = 0; i < 9; i++) {
      const x = 120 + i * 138, base = VIEW.height - 46 - Math.sin(x * 0.006 + 2) * 20;
      ctx.strokeStyle = i % 2 ? 'rgba(239,111,143,0.75)' : 'rgba(242,166,90,0.75)';
      ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (const [dx, dy] of [[0, -52], [-24, -34], [24, -38], [-12, -62], [14, -66]]) {
        ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + dx * 0.4, base + dy * 0.6, x + dx, base + dy); ctx.stroke();
      }
    }
  } else if (zone.id === 'abyss') { // glowing vents + rock spires
    for (let i = 0; i < 6; i++) {
      const x = 180 + i * 205;
      ctx.fillStyle = 'rgba(10,16,34,0.9)';
      ctx.beginPath();
      ctx.moveTo(x - 34, VIEW.height); ctx.lineTo(x, VIEW.height - 130 - (i % 3) * 36); ctx.lineTo(x + 38, VIEW.height);
      ctx.fill();
      ctx.fillStyle = `rgba(255,140,80,${0.5 + 0.3 * Math.sin(t * 2 + i * 2)})`;
      ctx.beginPath(); ctx.arc(x, VIEW.height - 42, 7, 0, Math.PI * 2); ctx.fill();
    }
  } else { // shallows: swaying kelp
    ctx.strokeStyle = 'rgba(46,125,90,0.8)';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const x = 90 + i * 118, base = VIEW.height - 40;
      const sway = Math.sin(t * 1.4 + i * 1.3) * 16;
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + sway, base - 70, x + sway * 1.7, base - 128 - (i % 3) * 22);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The little boat, the angler, and the rod (bend 0..110, aim in radians).
export function drawBoatAndAngler(ctx, t, bend, aimAngle, lightLevel = 0) {
  const bob = Math.sin(t * 1.7) * 4;
  const tilt = Math.sin(t * 1.7 + 0.6) * 0.02;
  ctx.save();
  ctx.translate(BOAT_X, VIEW.waterY + bob);
  ctx.rotate(tilt);
  // Hull with painted stripe.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(-118, -6); ctx.lineTo(122, -6); ctx.lineTo(88, 40); ctx.lineTo(-82, 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94a6b';
  ctx.fillRect(-112, 2, 226, 9);
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(-124, -14, 252, 10);
  // Lantern post when the boat light is owned.
  if (lightLevel > 0) {
    ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-96, -12); ctx.lineTo(-96, -74); ctx.stroke();
    const flicker = 0.8 + 0.2 * Math.sin(t * 9);
    const glow = ctx.createRadialGradient(-96, -82, 2, -96, -82, 64);
    glow.addColorStop(0, `rgba(255,226,150,${0.9 * flicker})`);
    glow.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-164, -150, 136, 136);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(-96, -82, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 2.5;
    ctx.strokeRect(-105, -94, 18, 24);
  }
  // Angler: coat, head, hat, arm to the rod.
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath();
  ctx.moveTo(18, -12); ctx.quadraticCurveTo(16, -66, 34, -78);
  ctx.quadraticCurveTo(54, -66, 54, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(37, -92, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e6f8e';
  ctx.beginPath(); ctx.ellipse(37, -103, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(24, -118, 26, 14);
  ctx.strokeStyle = '#d99a35'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(46, -62); ctx.lineTo(ROD_BASE.x - BOAT_X, ROD_BASE.y - VIEW.waterY + 6); ctx.stroke();
  ctx.restore();
  // Rod: a tapered curve from hands to tip, flexing with bend.
  const tip = rodTip(bend, aimAngle);
  const mid = {
    x: (ROD_BASE.x + tip.x) / 2 + Math.min(1, bend / 110) * 26,
    y: (ROD_BASE.y + tip.y) / 2 - 18 + Math.min(1, bend / 110) * 30,
  };
  ctx.strokeStyle = '#5a3d22';
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 5.5 - i * 1.6;
    ctx.beginPath();
    ctx.moveTo(ROD_BASE.x + (mid.x - ROD_BASE.x) * (i / 3), ROD_BASE.y + (mid.y - ROD_BASE.y) * (i / 3) - (i ? 4 : 0));
    ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
    ctx.stroke();
  }
  // Reel spool.
  ctx.fillStyle = '#33414f';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 8, ROD_BASE.y + 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d4de';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 8, ROD_BASE.y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
  return tip;
}

// Fishing line from rod tip to a point, sagging when slack, taut + coloured
// when the tension climbs. tension 0..130.
export function drawLine(ctx, tip, end, tension, t) {
  const slack = Math.max(0, 1 - tension / 46);
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + slack * 90 + Math.sin(t * 3) * slack * 6;
  const danger = Math.min(1, Math.max(0, (tension - 74) / 36));
  ctx.strokeStyle = danger > 0.05
    ? `rgba(255,${Math.round(120 - danger * 90)},60,0.95)`
    : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = 1.6 + danger * 1.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, t, biteFlash = 0) {
  const bob = Math.sin(t * 2.6 + x * 0.02) * 3 - biteFlash * 9;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 6 - bob, 17 + biteFlash * 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#7a2b2b'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -19); ctx.stroke();
  if (biteFlash > 0) {
    ctx.fillStyle = '#ffd257';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -34 - biteFlash * 8);
  }
  ctx.restore();
}

// Simple pooled particles: splash droplets, rising bubbles, coin sparkles.
export class Particles {
  constructor() { this.items = []; }
  splash(x, y, n = 26, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const v = (90 + Math.random() * 230) * power;
      this.items.push({ kind: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.55 + Math.random() * 0.5, age: 0, r: 2 + Math.random() * 3.4 });
    }
  }
  bubbles(x, y, n = 8) {
    for (let i = 0; i < n; i++) {
      this.items.push({ kind: 'bubble', x: x + (Math.random() - 0.5) * 60, y: y + Math.random() * 30,
        vx: (Math.random() - 0.5) * 14, vy: -(26 + Math.random() * 44),
        life: 1.6 + Math.random() * 1.6, age: 0, r: 2 + Math.random() * 4.5 });
    }
  }
  sparkles(x, y, n = 22) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 150;
      this.items.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.7 + Math.random() * 0.6, age: 0, r: 2 + Math.random() * 3 });
    }
  }
  update(dt) {
    for (const p of this.items) {
      p.age += dt;
      if (p.kind === 'drop') p.vy += 640 * dt;
      if (p.kind === 'spark') p.vy += 190 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'bubble') p.x += Math.sin(p.age * 6 + p.r * 9) * 22 * dt;
    }
    this.items = this.items.filter((p) => p.age < p.life && p.y < VIEW.height + 10);
  }
  draw(ctx) {
    for (const p of this.items) {
      const f = 1 - p.age / p.life;
      if (p.kind === 'bubble') {
        ctx.strokeStyle = `rgba(210,240,255,${0.75 * f})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(255,210,87,${f})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * f + 0.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(235,250,255,${0.9 * f})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}
