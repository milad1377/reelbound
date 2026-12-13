// Reelbound sound: every noise is synthesized with WebAudio — cast whoosh,
// splash, bite plip, reel clicks, surge strain, catch fanfare. No audio files.
let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export const isMuted = () => muted;
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

function tone(freq, dur, { type = 'sine', vol = 0.25, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.2, from = 1200, to = 300, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  cast()    { noise(0.45, { vol: 0.16, from: 600, to: 2400 }); },
  splash()  { noise(0.35, { vol: 0.3, from: 1800, to: 400 }); tone(320, 0.18, { slide: -180, vol: 0.12 }); },
  nibble()  { tone(880, 0.07, { type: 'triangle', vol: 0.1 }); },
  bite()    { tone(1180, 0.1, { type: 'triangle', vol: 0.22 }); tone(1560, 0.14, { type: 'triangle', vol: 0.22, delay: 0.09 }); noise(0.2, { vol: 0.18, from: 2000, to: 600 }); },
  hook()    { tone(520, 0.12, { type: 'square', vol: 0.08, slide: 300 }); },
  reel()    { tone(2100 + Math.random() * 500, 0.03, { type: 'square', vol: 0.035 }); },
  strain()  { tone(140, 0.3, { type: 'sawtooth', vol: 0.07, slide: 90 }); },
  snap()    { noise(0.15, { vol: 0.35, from: 3200, to: 500 }); tone(190, 0.35, { slide: -120, vol: 0.18 }); },
  escape()  { noise(0.5, { vol: 0.2, from: 900, to: 250 }); tone(440, 0.4, { slide: -260, vol: 0.12 }); },
  coin()    { tone(1320, 0.09, { type: 'triangle', vol: 0.16 }); tone(1760, 0.16, { type: 'triangle', vol: 0.16, delay: 0.07 }); },
  buy()     { tone(990, 0.1, { type: 'triangle', vol: 0.18 }); tone(1480, 0.18, { type: 'triangle', vol: 0.18, delay: 0.08 }); },
  denied()  { tone(220, 0.16, { type: 'square', vol: 0.08 }); },
  fanfare(legendary) {
    const notes = legendary ? [523, 659, 784, 1046, 1318, 1568] : [523, 659, 784, 1046];
    notes.forEach((f, i) => tone(f, 0.32, { type: 'triangle', vol: 0.2, delay: i * 0.11 }));
    noise(0.6, { vol: 0.14, from: 1500, to: 500, delay: 0.05 });
  },
  dayEnd(won) {
    const notes = won ? [392, 523, 659, 784] : [392, 330, 262];
    notes.forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.18, delay: i * 0.16 }));
  },
};
