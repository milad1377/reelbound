// Reelbound save state: one plain object, persisted to localStorage, plus the
// progression rules (zone unlocks, gear stats, day rollover) derived from it.
import { CASTS_PER_DAY, SEASON_DAYS, UPGRADES, ZONES, quotaForDay, weatherForDay } from './config.js';

const SAVE_KEY = 'reelbound-save-v1';

export function freshSave() {
  return {
    coins: 25, day: 1, castsLeft: CASTS_PER_DAY, dayEarned: 0,
    totalKg: 0, totalCaught: 0, bestKg: 0, zone: 'shallows',
    gear: { rod: 0, line: 0, lure: 0, light: 0 },
    log: {},           // speciesId -> { count, bestKg, earned }
    history: [],       // finished days: { day, earned, quota, met }
    seasonDone: false, won: false,
  };
}

export function loadSave(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    const base = freshSave();
    return { ...base, ...parsed, gear: { ...base.gear, ...(parsed.gear || {}) } };
  } catch {
    return freshSave();
  }
}

export function persistSave(storage, save) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}

export function wipeSave(storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  return freshSave();
}

// Flatten the four gear tracks into the numbers the fight actually uses.
export function gearStats(save) {
  const tier = (id) => UPGRADES.find((u) => u.id === id).tiers[save.gear[id]];
  const rod = tier('rod'), line = tier('line'), lure = tier('lure'), light = tier('light');
  return {
    reelSpeed: rod.reel, snapAt: line.snap, green: line.green,
    rareBoost: lure.rare, biteSpeed: lure.bite, light: light.light,
  };
}

export function zoneUnlocked(save, zone) {
  if (save.totalKg < zone.unlockKg) return false;
  if (zone.needsLight && gearStats(save).light < 1) return false;
  return true;
}

export const currentZone = (save) => ZONES.find((z) => z.id === save.zone) || ZONES[0];
export const todaysQuota = (save) => quotaForDay(save.day);
export const todaysWeather = (save) => weatherForDay(save.day);

// Record a landed fish: coins, weight, collection book. Returns the coin payout.
export function recordCatch(save, species, kg) {
  const payout = Math.round(species.coins * (0.6 + kg / species.kg[1]));
  save.coins += payout;
  save.dayEarned += payout;
  save.totalKg = Math.round((save.totalKg + kg) * 10) / 10;
  save.totalCaught += 1;
  save.bestKg = Math.max(save.bestKg, kg);
  const entry = save.log[species.id] || { count: 0, bestKg: 0, earned: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  entry.earned += payout;
  save.log[species.id] = entry;
  return payout;
}

// Close the day: judge the quota, bank a bonus, advance or end the season.
// Returns a summary the day-end panel renders.
export function closeDay(save) {
  const quota = todaysQuota(save);
  const met = save.dayEarned >= quota;
  const bonus = met ? Math.round(quota * 0.5) : 0;
  save.coins += bonus;
  const summary = { day: save.day, earned: save.dayEarned, quota, met, bonus };
  save.history.push({ day: save.day, earned: save.dayEarned, quota, met });
  if (!met) {
    save.seasonDone = true;
    save.won = false;
  } else if (save.day >= SEASON_DAYS) {
    save.seasonDone = true;
    save.won = true;
  } else {
    save.day += 1;
    save.castsLeft = CASTS_PER_DAY;
    save.dayEarned = 0;
  }
  return summary;
}

export function buyUpgrade(save, trackId) {
  const track = UPGRADES.find((u) => u.id === trackId);
  const next = track.tiers[save.gear[trackId] + 1];
  if (!next || save.coins < next.cost) return false;
  save.coins -= next.cost;
  save.gear[trackId] += 1;
  return true;
}
