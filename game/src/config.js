// Reelbound tuning tables: the three fishing spots, every species that swims in
// them, the shop's gear ladder, and the weather each day can roll. Pure data —
// the fight, the renderer and the panels all read from here.

export const VIEW = { width: 1280, height: 800, waterY: 300 };

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c7d4', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fe0a8', stars: 2 },
  rare:      { label: 'Rare',      color: '#5ec8ff', stars: 3 },
  epic:      { label: 'Epic',      color: '#c792ff', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffd257', stars: 5 },
};

// body/fin/belly paint the fish; pattern picks its markings in fish-art.js;
// fight = [stamina, surgeRate, pull] drives fight.js behaviour.
export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', zone: 'shallows', rarity: 'common',
    kg: [0.1, 0.5], coins: 6, body: '#a8d8e8', fin: '#6fb3cc', belly: '#eaf7fb',
    pattern: 'plain', shape: 'slim', fight: [0.7, 0.25, 0.6], blurb: 'See-through and unbothered.' },
  { id: 'ember-perch', name: 'Ember Perch', zone: 'shallows', rarity: 'common',
    kg: [0.4, 1.6], coins: 11, body: '#f08a3c', fin: '#c25e1e', belly: '#ffd9a8',
    pattern: 'stripes', shape: 'round', fight: [0.9, 0.35, 0.8], blurb: 'Warm as a coal, twice as feisty.' },
  { id: 'reed-pike', name: 'Reed Pike', zone: 'shallows', rarity: 'uncommon',
    kg: [1.2, 4.2], coins: 24, body: '#5d8f4e', fin: '#3d6633', belly: '#d8e6b0',
    pattern: 'spots', shape: 'long', fight: [1.15, 0.55, 1.1], blurb: 'An ambush with teeth.' },
  { id: 'sun-carp', name: 'Sun Carp', zone: 'shallows', rarity: 'rare',
    kg: [2.5, 7.5], coins: 55, body: '#f2c14e', fin: '#d98a2b', belly: '#fff0c0',
    pattern: 'scales', shape: 'round', fight: [1.35, 0.5, 1.25], blurb: 'It carries a little noon with it.' },
  { id: 'coral-snapper', name: 'Coral Snapper', zone: 'reef', rarity: 'common',
    kg: [0.8, 3.0], coins: 22, body: '#ef6f8f', fin: '#c94a6b', belly: '#ffd3de',
    pattern: 'stripes', shape: 'round', fight: [1.1, 0.5, 1.05], blurb: 'Pink, proud, and quick to bite.' },
  { id: 'prism-trout', name: 'Prism Trout', zone: 'reef', rarity: 'uncommon',
    kg: [1.0, 3.8], coins: 38, body: '#4ecdc4', fin: '#2b8f9e', belly: '#d9fff4',
    pattern: 'spots', shape: 'slim', fight: [1.25, 0.7, 1.15], blurb: 'Every scale bends the light.' },
  { id: 'thorn-grouper', name: 'Thorn Grouper', zone: 'reef', rarity: 'rare',
    kg: [3.5, 10.0], coins: 80, body: '#7a5ea8', fin: '#523d78', belly: '#cdbce8',
    pattern: 'spines', shape: 'heavy', fight: [1.6, 0.6, 1.5], blurb: 'A boulder that resents you.' },
  { id: 'lantern-eel', name: 'Lantern Eel', zone: 'reef', rarity: 'epic',
    kg: [2.0, 6.5], coins: 140, body: '#2e6f8e', fin: '#ffd257', belly: '#bfe9ff',
    pattern: 'glow', shape: 'eel', fight: [1.7, 0.85, 1.45], blurb: 'It lights its own way home.' },
  { id: 'gloom-angler', name: 'Gloom Angler', zone: 'abyss', rarity: 'uncommon',
    kg: [2.5, 8.0], coins: 90, body: '#3a4a6b', fin: '#232f47', belly: '#8fa3c4',
    pattern: 'glow', shape: 'heavy', fight: [1.7, 0.7, 1.6], blurb: 'The lure is not for you. Probably.' },
  { id: 'void-koi', name: 'Void Koi', zone: 'abyss', rarity: 'rare',
    kg: [1.5, 5.0], coins: 160, body: '#1c2438', fin: '#e8e4ff', belly: '#5a6a94',
    pattern: 'stars', shape: 'slim', fight: [1.85, 0.9, 1.6], blurb: 'A constellation that learned to swim.' },
  { id: 'abyss-ray', name: 'Abyss Ray', zone: 'abyss', rarity: 'epic',
    kg: [6.0, 18.0], coins: 260, body: '#46538c', fin: '#2c3560', belly: '#aab6e0',
    pattern: 'spots', shape: 'ray', fight: [2.1, 0.75, 1.95], blurb: 'A slow wing over a deeper dark.' },
  { id: 'crown-leviathan', name: 'Crown Leviathan', zone: 'abyss', rarity: 'legendary',
    kg: [22.0, 40.0], coins: 900, body: '#8e2f4f', fin: '#ffd257', belly: '#f2c9a0',
    pattern: 'crown', shape: 'heavy', fight: [2.8, 1.0, 2.3], blurb: 'Old royalty. It does not come quietly.' },
];

export const ZONES = [
  { id: 'shallows', name: 'The Shallows', unlockKg: 0,
    sky: ['#7ec8e3', '#cdeef7'], water: ['#2e9db8', '#14607e'], deep: '#0d4a63',
    hill: '#3f7d6b', hint: 'Calm water, eager fish. Learn the reel here.' },
  { id: 'reef', name: 'Coral Reef', unlockKg: 12,
    sky: ['#f2a65a', '#f7d9a8'], water: ['#1b7f9e', '#0d4a6e'], deep: '#093a5c',
    hill: '#6b4a5e', hint: 'Unlocks at 12 kg landed. Surges get honest here.' },
  { id: 'abyss', name: 'The Abyss', unlockKg: 45, needsLight: true,
    sky: ['#1b2447', '#3a3f6e'], water: ['#123a5e', '#060f24'], deep: '#040a1a',
    hill: '#141c36', hint: '45 kg landed + a boat light. Legends live below.' },
];

export const WEATHERS = {
  calm:   { label: 'Calm',   icon: '☀', bite: 1.0,  wobble: 0,   rare: 1.0,
            note: 'Glassy water. Fish bite steady.' },
  windy:  { label: 'Windy',  icon: '≋', bite: 0.8,  wobble: 5,   rare: 1.25,
            note: 'Chop on the surface. Tension wobbles.' },
  stormy: { label: 'Stormy', icon: 'ϟ', bite: 0.62, wobble: 9,   rare: 1.7,
            note: 'Big weather, big fish, wild line.' },
};

// Each track: 4 tiers. effect text is what the shop shows; numbers feed fight.js.
export const UPGRADES = [
  { id: 'rod', name: 'Rod', icon: '🎣',
    tiers: [
      { name: 'Bamboo Rod',    cost: 0,   reel: 1.0,  note: 'Bends. Mostly.' },
      { name: 'Cedar Rod',     cost: 60,  reel: 1.18, note: 'Reel speed +18%.' },
      { name: 'Carbon Rod',    cost: 180, reel: 1.4,  note: 'Reel speed +40%.' },
      { name: 'Leviathan Rod', cost: 450, reel: 1.7,  note: 'Reel speed +70%.' },
    ] },
  { id: 'line', name: 'Line', icon: '🧵',
    tiers: [
      { name: 'Hemp Line',     cost: 0,   snap: 100, green: [36, 72], note: 'Snaps at full tension.' },
      { name: 'Braided Line',  cost: 70,  snap: 112, green: [34, 76], note: 'Wider safe zone.' },
      { name: 'Steel Leader',  cost: 200, snap: 126, green: [32, 80], note: 'Wider still, harder to snap.' },
      { name: 'Moonthread',    cost: 500, snap: 145, green: [30, 84], note: 'Nearly unbreakable.' },
    ] },
  { id: 'lure', name: 'Lure', icon: '✦',
    tiers: [
      { name: 'Bread Crust',   cost: 0,   rare: 1.0,  bite: 1.0,  note: 'Fish are polite about it.' },
      { name: 'Copper Spoon',  cost: 55,  rare: 1.5,  bite: 0.9,  note: 'Rare odds ×1.5, faster bites.' },
      { name: 'Glow Jig',      cost: 170, rare: 2.2,  bite: 0.8,  note: 'Rare odds ×2.2.' },
      { name: 'Starlight Lure', cost: 420, rare: 3.2, bite: 0.7,  note: 'Rare odds ×3.2. Legends notice.' },
    ] },
  { id: 'light', name: 'Boat Light', icon: '🔦',
    tiers: [
      { name: 'No Light',      cost: 0,   light: 0, note: 'The Abyss stays shut.' },
      { name: 'Storm Lantern', cost: 120, light: 1, note: 'Opens the Abyss.' },
      { name: 'Dawn Lamp',     cost: 300, light: 2, note: 'Abyss bites come faster.' },
      { name: 'Sun-in-a-Jar',  cost: 650, light: 3, note: 'The deep glows back.' },
    ] },
];

export const SEASON_DAYS = 7;
export const CASTS_PER_DAY = 10;
export const quotaForDay = (day) => 40 + (day - 1) * 45 + (day > 4 ? (day - 4) * 40 : 0);

// Deterministic weather per day so a season feels planned, not random noise.
export function weatherForDay(day, seed = 7) {
  const table = ['calm', 'windy', 'calm', 'stormy', 'windy', 'calm', 'stormy'];
  return WEATHERS[table[(day - 1 + seed) % table.length]] || WEATHERS.calm;
}

export const speciesInZone = (zoneId) => SPECIES.filter((s) => s.zone === zoneId);
export const speciesById = (id) => SPECIES.find((s) => s.id === id);
