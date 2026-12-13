// Reelbound fish art: each species is drawn from its shape + pattern recipe so
// a perch never looks like an eel. All canvas paths, animated tail wag.

// Body proportions per shape: [length, height] in units of the fish's size.
const SHAPES = {
  slim:  [2.2, 0.62],
  round: [1.7, 0.95],
  long:  [2.7, 0.5],
  heavy: [1.9, 1.05],
  eel:   [3.0, 0.42],
  ray:   [2.1, 0.55],
};

function bodyPath(ctx, len, hgt, shape) {
  ctx.beginPath();
  if (shape === 'ray') {
    ctx.moveTo(len * 0.55, 0);
    ctx.quadraticCurveTo(len * 0.1, -hgt * 1.15, -len * 0.5, -hgt * 0.25);
    ctx.quadraticCurveTo(-len * 0.62, 0, -len * 0.5, hgt * 0.25);
    ctx.quadraticCurveTo(len * 0.1, hgt * 1.15, len * 0.55, 0);
  } else if (shape === 'eel') {
    ctx.moveTo(len * 0.5, -hgt * 0.32);
    ctx.quadraticCurveTo(0, -hgt * 0.85, -len * 0.52, -hgt * 0.1);
    ctx.quadraticCurveTo(-len * 0.58, 0, -len * 0.52, hgt * 0.1);
    ctx.quadraticCurveTo(0, hgt * 0.85, len * 0.5, hgt * 0.32);
    ctx.quadraticCurveTo(len * 0.62, 0, len * 0.5, -hgt * 0.32);
  } else {
    ctx.moveTo(len * 0.55, 0);
    ctx.quadraticCurveTo(len * 0.25, -hgt * 0.62, -len * 0.18, -hgt * 0.5);
    ctx.quadraticCurveTo(-len * 0.48, -hgt * 0.34, -len * 0.5, 0);
    ctx.quadraticCurveTo(-len * 0.48, hgt * 0.34, -len * 0.18, hgt * 0.5);
    ctx.quadraticCurveTo(len * 0.25, hgt * 0.62, len * 0.55, 0);
  }
  ctx.closePath();
}

function drawPattern(ctx, sp, len, hgt, t) {
  ctx.save();
  bodyPath(ctx, len, hgt, sp.shape);
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = sp.fin;
    for (let i = 0; i < 4; i++) {
      const x = len * (0.28 - i * 0.19);
      ctx.beginPath();
      ctx.moveTo(x, -hgt * 0.7);
      ctx.quadraticCurveTo(x - len * 0.07, 0, x, hgt * 0.7);
      ctx.lineTo(x + len * 0.075, hgt * 0.7);
      ctx.quadraticCurveTo(x + len * 0.005, 0, x + len * 0.075, -hgt * 0.7);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'stars') {
    ctx.fillStyle = sp.pattern === 'stars' ? '#ffffff' : sp.fin;
    const spots = [[0.3, -0.18], [0.08, 0.14], [-0.12, -0.22], [-0.3, 0.1], [0.18, 0.26], [-0.02, -0.05], [0.42, 0.1]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(len * fx, hgt * fy, hgt * (sp.pattern === 'stars' ? 0.045 : 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
    if (sp.pattern === 'stars') { // a little constellation line
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(1, hgt * 0.02);
      ctx.beginPath();
      ctx.moveTo(len * 0.3, -hgt * 0.18);
      ctx.lineTo(len * 0.08, hgt * 0.14);
      ctx.lineTo(-len * 0.12, -hgt * 0.22);
      ctx.lineTo(-len * 0.3, hgt * 0.1);
      ctx.stroke();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(1.2, hgt * 0.035);
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 5; col++) {
        ctx.beginPath();
        ctx.arc(len * (0.34 - col * 0.17) + (row % 2) * len * 0.05, hgt * row * 0.24, hgt * 0.17, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'spines') {
    ctx.fillStyle = sp.fin;
    for (let i = 0; i < 6; i++) {
      const x = len * (0.36 - i * 0.15);
      ctx.beginPath();
      ctx.moveTo(x, -hgt * 0.42);
      ctx.lineTo(x - len * 0.045, -hgt * 0.78);
      ctx.lineTo(x - len * 0.1, -hgt * 0.4);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow' || sp.pattern === 'crown') {
    const pulse = 0.65 + 0.35 * Math.sin(t * 4);
    ctx.fillStyle = `rgba(255,210,87,${0.75 * pulse})`;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.34 - i * 0.18), hgt * 0.16, hgt * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Belly sheen along the lower body.
  ctx.fillStyle = sp.belly;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(len * 0.05, hgt * 0.42, len * 0.42, hgt * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Draw one fish centred at (x, y). size = body length in px; facing = 1 | -1.
// opts: { silhouette, alpha, struggle } — struggle speeds the tail wag.
export function drawFish(ctx, sp, x, y, size, facing, t, opts = {}) {
  const [lenU, hgtU] = SHAPES[sp.shape] || SHAPES.round;
  const len = size;
  const hgt = size * (hgtU / lenU);
  const wag = Math.sin(t * (opts.struggle ? 16 : 6) + x * 0.01) * (opts.struggle ? 0.34 : 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.silhouette) {
    ctx.fillStyle = 'rgba(10,22,38,0.85)';
    bodyPath(ctx, len, hgt, sp.shape);
    ctx.fill();
    ctx.beginPath(); // tail
    ctx.moveTo(-len * 0.48, 0);
    ctx.lineTo(-len * 0.78, -hgt * 0.55 + wag * hgt);
    ctx.lineTo(-len * 0.78, hgt * 0.55 + wag * hgt);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Tail fin, wagging behind the body.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.62 + wag * hgt, -len * 0.8, -hgt * 0.58 + wag * hgt);
  ctx.quadraticCurveTo(-len * 0.66, wag * hgt * 0.7, -len * 0.8, hgt * 0.58 + wag * hgt);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.62 + wag * hgt, -len * 0.46, 0);
  ctx.fill();
  if (sp.shape === 'ray') { // whip tail
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(2, hgt * 0.07);
    ctx.beginPath();
    ctx.moveTo(-len * 0.55, 0);
    ctx.quadraticCurveTo(-len * 0.95, wag * hgt * 1.6, -len * 1.25, wag * hgt * 2.2);
    ctx.stroke();
  }
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -hgt * 0.44);
  ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.95, -len * 0.34, -hgt * 0.42);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.3, len * 0.12, -hgt * 0.44);
  ctx.fill();
  // Body + pattern.
  const grad = ctx.createLinearGradient(0, -hgt * 0.6, 0, hgt * 0.6);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, len, hgt, sp.shape);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,24,40,0.35)';
  ctx.lineWidth = Math.max(1, hgt * 0.03);
  ctx.stroke();
  drawPattern(ctx, sp, len, hgt, t);
  // Pectoral fin.
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.12);
  ctx.quadraticCurveTo(-len * 0.04, hgt * 0.62, -len * 0.2, hgt * 0.55);
  ctx.quadraticCurveTo(-len * 0.02, hgt * 0.2, len * 0.16, hgt * 0.12);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Gill curve + eye + mouth.
  ctx.strokeStyle = 'rgba(6,24,40,0.4)';
  ctx.lineWidth = Math.max(1.2, hgt * 0.035);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.34, -0.45 * Math.PI, 0.45 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, hgt * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10202f';
  ctx.beginPath(); ctx.arc(len * 0.41, -hgt * 0.14, hgt * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(6,24,40,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.52, hgt * 0.08, hgt * 0.09, 0.1 * Math.PI, 0.7 * Math.PI);
  ctx.stroke();
  // Angler / crown extras: a glowing lure stalk, or a golden crown.
  if (sp.pattern === 'glow' && sp.shape === 'heavy') {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(2, hgt * 0.05);
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -hgt * 0.45);
    ctx.quadraticCurveTo(len * 0.55, -hgt * 0.95, len * 0.72, -hgt * 0.7);
    ctx.stroke();
    const pulse = 0.7 + 0.3 * Math.sin(t * 5);
    ctx.fillStyle = `rgba(255,224,130,${pulse})`;
    ctx.beginPath(); ctx.arc(len * 0.72, -hgt * 0.66, hgt * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  if (sp.pattern === 'crown') {
    ctx.fillStyle = '#ffd257';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1.5;
    const cx = len * 0.3, cy = -hgt * 0.52, cw = len * 0.24, ch = hgt * 0.34;
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, cy);
    ctx.lineTo(cx - cw / 2, cy - ch * 0.55);
    ctx.lineTo(cx - cw / 6, cy - ch * 0.2);
    ctx.lineTo(cx, cy - ch);
    ctx.lineTo(cx + cw / 6, cy - ch * 0.2);
    ctx.lineTo(cx + cw / 2, cy - ch * 0.55);
    ctx.lineTo(cx + cw / 2, cy);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Pixel size a species is drawn at, from its weight within its own range.
export function fishSizeFor(sp, kg) {
  const frac = Math.min(1, Math.max(0, (kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0])));
  return 90 + frac * 130 + (sp.rarity === 'legendary' ? 70 : 0);
}
