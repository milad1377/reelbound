// Reelbound fight logic: picking what bites, how long it takes, and the
// tension duel once hooked. The catch is read, not mashed — surges punish
// holding, dashes punish letting go, tired windows reward a steady reel.
import { RARITY, speciesInZone } from './config.js';

const RARITY_WEIGHT = { common: 100, uncommon: 42, rare: 16, epic: 5.5, legendary: 1.1 };

// Weighted pick from a zone's table. Lure, weather and a hot-ring cast all
// bend the odds toward the rare end of the table.
export function pickSpecies(zoneId, { rareBoost = 1, weatherRare = 1, hotRing = false } = {}, rng = Math.random) {
  const table = speciesInZone(zoneId);
  const bend = rareBoost * weatherRare * (hotRing ? 1.8 : 1);
  let total = 0;
  const weights = table.map((sp) => {
    const stars = RARITY[sp.rarity].stars;
    const w = RARITY_WEIGHT[sp.rarity] * Math.pow(bend, (stars - 1) * 0.45);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < table.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return table[i];
  }
  return table[table.length - 1];
}

export function rollWeight(sp, rng = Math.random) {
  // Skew toward the small end; a heavy one feels earned.
  const frac = Math.pow(rng(), 1.35);
  return Math.round((sp.kg[0] + frac * (sp.kg[1] - sp.kg[0])) * 10) / 10;
}

// Seconds until the real bite, after a few teasing nibbles.
export function biteDelay({ biteSpeed = 1, weatherBite = 1, light = 0, zoneId = 'shallows' } = {}, rng = Math.random) {
  let base = 2.2 + rng() * 3.6;
  if (zoneId === 'abyss') base *= 1.25 - light * 0.12;
  return Math.max(1.1, base * biteSpeed * weatherBite);
}

export const MOODS = {
  calm:  { label: 'Steady…',        cue: 'Reel it in — hold!' },
  surge: { label: 'SURGE!',         cue: 'Ease off or the line snaps!' },
  dash:  { label: 'DASHING AWAY!',  cue: 'Hold in the green to stop it!' },
  tired: { label: 'It is tiring…',  cue: 'Now! Reel hard!' },
};

export function createFight(sp, kg, gear, weather) {
  const [stamina, surgeRate, pull] = sp.fight;
  const sizeFrac = Math.min(1, kg / sp.kg[1]);
  return {
    species: sp, kg,
    distance: 100,            // 100 = far out, 0 = in the boat
    tension: 42,
    mood: 'calm', moodT: 1.6,
    phase: 1,                 // legendary fish enrage at half distance
    slackT: 0, elapsed: 0,
    stamina, surgeRate, pull: pull * (0.8 + sizeFrac * 0.45),
    gear, weather,
    outcome: null,            // 'caught' | 'snapped' | 'escaped'
    events: [],
  };
}

function nextMood(fight, rng) {
  const tiredChance = Math.min(0.42, 0.14 + fight.elapsed / 90);
  const roll = rng();
  if (roll < tiredChance) return ['tired', 1.8 + rng() * 1.2];
  if (roll < tiredChance + 0.34 * fight.surgeRate) return ['surge', 0.85 + rng() * 0.55];
  if (roll < tiredChance + 0.34 * fight.surgeRate + 0.26) return ['dash', 1.1 + rng() * 0.8];
  return ['calm', (1.8 + rng() * 1.8) / fight.stamina * 1.4];
}

// Advance the duel. `holding` = reel button held. Events land in fight.events
// ('surge', 'dash', 'tired', 'phase2', 'caught', 'snapped', 'escaped').
export function updateFight(fight, dt, holding, rng = Math.random) {
  if (fight.outcome) return fight;
  fight.events.length = 0;
  fight.elapsed += dt;
  const { gear, weather } = fight;
  const enraged = fight.phase === 2;

  fight.moodT -= dt * (enraged ? 1.35 : 1);
  if (fight.moodT <= 0) {
    const [mood, dur] = nextMood(fight, rng);
    fight.mood = mood;
    fight.moodT = dur;
    if (mood !== 'calm') fight.events.push(mood);
  }
  if (fight.species.rarity === 'legendary' && fight.phase === 1 && fight.distance < 52) {
    fight.phase = 2;
    fight.mood = 'surge';
    fight.moodT = 1.3;
    fight.events.push('phase2');
  }

  const [greenLo, greenHi] = gear.green;
  const inGreen = fight.tension >= greenLo && fight.tension <= greenHi;
  const wobble = weather.wobble ? Math.sin(fight.elapsed * 7.3) * weather.wobble * dt * 2.2 : 0;

  if (holding) {
    const strain = fight.mood === 'surge' ? 54 * fight.pull : fight.mood === 'tired' ? 10 : 25 * fight.pull;
    fight.tension += (strain + (enraged ? 8 : 0)) * dt + wobble;
    const reelRate = 10.5 * gear.reelSpeed * (fight.mood === 'tired' ? 1.85 : inGreen ? 1 : 0.5);
    fight.distance -= reelRate * dt;
    if (fight.mood === 'dash' && !inGreen) fight.distance += 6.5 * fight.pull * dt;
  } else {
    fight.tension -= 38 * dt;
    if (fight.mood === 'surge') fight.distance += 4.2 * fight.pull * dt;
    if (fight.mood === 'dash') fight.distance += 11 * fight.pull * dt;
    if (fight.mood === 'calm') fight.distance += 1.1 * fight.pull * dt;
  }
  fight.distance = Math.min(112, fight.distance);
  fight.tension = Math.max(0, fight.tension);

  if (fight.tension < 9) {
    fight.slackT += dt;
    if (fight.slackT > 2.1) { fight.outcome = 'escaped'; fight.events.push('escaped'); }
  } else {
    fight.slackT = Math.max(0, fight.slackT - dt * 2);
  }
  if (fight.tension >= gear.snapAt) { fight.outcome = 'snapped'; fight.events.push('snapped'); }
  if (fight.distance <= 0) { fight.distance = 0; fight.outcome = 'caught'; fight.events.push('caught'); }
  return fight;
}

// Where the fish sits on screen for a given distance: far = right + deep,
// near = at the boat, breaking the surface as it tires.
export function fishScreenPos(fight, view, t) {
  const frac = fight.distance / 100;
  const x = 330 + frac * 760;
  const depth = 120 + frac * 300 + Math.sin(t * 2.1) * 14;
  const y = view.waterY + depth * (fight.mood === 'tired' ? 0.45 : 1);
  return { x, y: Math.min(view.height - 90, y) };
}
