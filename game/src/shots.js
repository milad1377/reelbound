// Reelbound screenshot scenes (?shot=cover|fight|catch|shop). Each one poses a
// real mid-season save and a real game phase, so the frame is exactly what a
// player sees — the same renderer, the same HUD, the same fight state.
import { VIEW, speciesById, weatherForDay } from './config.js';
import { freshSave } from './state.js';

// A believable Day-3 angler: reef unlocked, some gear, a log with history.
function seasonedSave() {
  const save = freshSave();
  save.coins = 214;
  save.day = 3;
  save.castsLeft = 6;
  save.dayEarned = 96;
  save.totalKg = 38.4;
  save.totalCaught = 17;
  save.bestKg = 6.8;
  save.zone = 'reef';
  save.gear = { rod: 1, line: 1, lure: 1, light: 0 };
  save.log = {
    'glass-minnow': { count: 4, bestKg: 0.4, earned: 22 },
    'ember-perch': { count: 5, bestKg: 1.5, earned: 61 },
    'reed-pike': { count: 3, bestKg: 3.9, earned: 74 },
    'sun-carp': { count: 1, bestKg: 6.8, earned: 58 },
    'coral-snapper': { count: 3, bestKg: 2.7, earned: 69 },
    'prism-trout': { count: 1, bestKg: 3.1, earned: 41 },
  };
  return save;
}

export function stageShot(name, G, { createFight, gearStats }) {
  G.save = seasonedSave();
  G.t = 12.4;
  G.screen = 'play';
  G.phase = 'idle';
  G.toast = null;

  if (name === 'cover') {
    // Dusk on the reef, a Prism Trout thrashing at the surface on a taut line,
    // quota bar filling, catches counted — the whole game in one frame.
    G.save.castsLeft = 3; // late day: sky gone amber
    const sp = speciesById('prism-trout');
    G.fight = createFight(sp, 3.4, gearStats(G.save), weatherForDay(G.save.day));
    G.fight.distance = 26;
    G.fight.tension = 58;
    G.fight.mood = 'tired';
    G.fight.moodT = 2;
    G.phase = 'fight';
    G.holding = true;
    G.particles.splash(560, VIEW.waterY, 40, 1.4);
    G.particles.bubbles(560, VIEW.waterY + 90, 10);
  } else if (name === 'fight') {
    // The Abyss on a stormy Day 7: Crown Leviathan, phase two, needle hot.
    G.save.day = 7;
    G.save.castsLeft = 4;
    G.save.dayEarned = 388;
    G.save.coins = 640;
    G.save.totalKg = 121.6;
    G.save.totalCaught = 43;
    G.save.zone = 'abyss';
    G.save.gear = { rod: 2, line: 2, lure: 2, light: 2 };
    const sp = speciesById('crown-leviathan');
    G.fight = createFight(sp, 31.5, gearStats(G.save), weatherForDay(7));
    G.fight.distance = 44;
    G.fight.tension = 84;
    G.fight.mood = 'surge';
    G.fight.moodT = 1;
    G.fight.phase = 2;
    G.phase = 'fight';
    G.holding = false;
    G.shake = 0.25;
    G.particles.splash(700, VIEW.waterY, 34, 1.3);
    G.particles.bubbles(700, VIEW.waterY + 160, 12);
  } else if (name === 'catch') {
    // The catch card: species, rarity, weight, coins, day quota — counted.
    G.save.castsLeft = 5;
    G.catchInfo = { species: speciesById('sun-carp'), kg: 6.8, payout: 58, isNew: true };
    G.phase = 'caught';
    G.particles.sparkles(640, 300, 26);
  } else if (name === 'shop') {
    // The tackle shop over the reef at dusk: gear ladder + day takings.
    G.save.castsLeft = 2;
    G.screen = 'shop';
    G.returnTo = 'play';
  } else if (name === 'log') {
    G.screen = 'log';
    G.returnTo = 'play';
  } else {
    G.screen = 'title';
  }
}
