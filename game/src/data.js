// Neon Orchard Grand Prix — procedural content catalogue.
// Every count the title screen advertises is computed from these tables:
// 8 cups x 4 tracks, 36 racers, 24 karts, 18 items and 6 modes, all playable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const BIOMES = [
  { id: 'orchard', name: 'Neon Orchard', sky: '#1d3a2a', ground: '#275c3a', ground2: '#1f4c30', road: '#3b3f4a', edge: '#ffd94d', accent: '#ff7ab6', deco: 'tree' },
  { id: 'harbor', name: 'Lantern Harbor', sky: '#12314d', ground: '#1d5f7a', ground2: '#174e66', road: '#46424e', edge: '#7ee8fa', accent: '#ffb347', deco: 'buoy' },
  { id: 'desert', name: 'Amber Dunes', sky: '#5c3a17', ground: '#c98f45', ground2: '#b37d38', road: '#5a4a3a', edge: '#fff3c4', accent: '#ff6b4a', deco: 'cactus' },
  { id: 'frost', name: 'Aurora Frost', sky: '#16283f', ground: '#cfe8f2', ground2: '#b7d6e6', road: '#4a5a6e', edge: '#a8ffdc', accent: '#b48cff', deco: 'pine' },
  { id: 'volcano', name: 'Ember Caldera', sky: '#2b1214', ground: '#4a2320', ground2: '#3a1b19', road: '#37303a', edge: '#ff9f43', accent: '#ff4757', deco: 'rock' },
  { id: 'bamboo', name: 'Bamboo Hollow', sky: '#14301f', ground: '#2e6b3e', ground2: '#255734', road: '#4e4638', edge: '#d8ff7a', accent: '#7bed9f', deco: 'bamboo' },
  { id: 'candy', name: 'Sugarworks', sky: '#4a1f3d', ground: '#8e4a72', ground2: '#7a3e61', road: '#55405e', edge: '#ffd6f2', accent: '#7ee8fa', deco: 'lollipop' },
  { id: 'starlight', name: 'Starlight Circuit', sky: '#10142e', ground: '#232a52', ground2: '#1b2142', road: '#333a5e', edge: '#ffe66d', accent: '#ff7ab6', deco: 'star' },
];
const TRACK_WORDS = [
  ['Blossom Loop', 'Cider Hairpin', 'Firefly Hollow', 'Orchard Crown'],
  ['Tidepool Sprint', 'Lantern Pier', 'Gullwing Bend', 'Harbor Lights GP'],
  ['Mirage Mile', 'Cactus Canyon', 'Sunspike Ridge', 'Dune Crown'],
  ['Snowdrift Oval', 'Aurora Descent', 'Icicle Chicanes', 'Polar Crown'],
  ['Ashfall Straight', 'Lava Tube Twist', 'Cinder Spiral', 'Caldera Crown'],
  ['Panda Path', 'Mist Falls', 'Bamboo Slalom', 'Hollow Crown'],
  ['Gumdrop Garden', 'Caramel Curves', 'Frosting Falls', 'Sugar Crown'],
  ['Comet Tail', 'Nebula Hairpin', 'Moonrise Mile', 'Starlight Crown'],
];
const CUP_NAMES = ['Blossom Cup', 'Harbor Cup', 'Amber Cup', 'Aurora Cup', 'Ember Cup', 'Bamboo Cup', 'Sugar Cup', 'Starlight Cup'];
export const CUPS = CUP_NAMES.map((name, ci) => ({
  id: `cup-${ci}`, name, biome: BIOMES[ci],
  tracks: TRACK_WORDS[ci].map((tname, ti) => ({
    id: `track-${ci}-${ti}`, name: tname, cupIndex: ci, indexInCup: ti,
    seed: 9100 + ci * 131 + ti * 17, laps: ti === 3 ? 4 : 3,
    difficulty: ti + 1, biome: BIOMES[ci],
    corners: 7 + ((ci * 3 + ti * 2) % 6),
  })),
}));
export const TRACKS = CUPS.flatMap((cup) => cup.tracks);
const RACER_NAMES = [
  'Pip', 'Mabel', 'Jun', 'Sora', 'Bram', 'Tilly', 'Omar', 'Ines', 'Kiko', 'Rune',
  'Ada', 'Felix', 'Noor', 'Cleo', 'Hugo', 'Mina', 'Ezra', 'Lila', 'Tobias', 'Wren',
  'Yara', 'Silas', 'Opal', 'Dario', 'Fern', 'Amos', 'Ivy', 'Caspar', 'Nia', 'Orin',
  'Paloma', 'Rex', 'Suki', 'Thane', 'Uma', 'Vera',
];
const RACER_TITLES = ['the Orchard Fox', 'Harbor Cat', 'Dune Hare', 'Frost Owl', 'Ember Newt', 'Bamboo Panda'];
export const RACERS = RACER_NAMES.map((name, i) => {
  const rng = mulberry32(400 + i * 37);
  return {
    id: `racer-${i}`, name, title: RACER_TITLES[i % RACER_TITLES.length],
    hue: (i * 47) % 360, color: `hsl(${(i * 47) % 360} 82% 58%)`,
    skill: 0.79 + rng() * 0.17, aggression: rng(), driftLove: rng(),
    homeTrack: TRACKS[i % TRACKS.length].name,
  };
});
const KART_WORDS = ['Comet', 'Badger', 'Teapot', 'Rocket', 'Mango', 'Puddle', 'Falcon', 'Biscuit', 'Orbit', 'Clover', 'Ember', 'Puffin'];
const KART_SUFFIX = ['Mk I', 'Mk II'];
export const KARTS = KART_WORDS.flatMap((word, wi) => KART_SUFFIX.map((suffix, si) => {
  const rng = mulberry32(700 + wi * 53 + si * 11);
  return {
    id: `kart-${wi}-${si}`, name: `${word} ${suffix}`,
    speed: 3 + Math.round(rng() * 6), accel: 3 + Math.round(rng() * 6),
    handling: 3 + Math.round(rng() * 6), weight: 3 + Math.round(rng() * 6),
    hue: (wi * 61 + si * 140) % 360,
  };
}));
export const ITEMS = [
  { id: 'boost', name: 'Pepper Boost', icon: '🚀', kind: 'boost', blurb: 'A fiery burst of speed' },
  { id: 'triple-boost', name: 'Triple Pepper', icon: '🔥', kind: 'boost3', blurb: 'Three boosts, stored' },
  { id: 'shield', name: 'Bubble Shield', icon: '🫧', kind: 'shield', blurb: 'Blocks one hit' },
  { id: 'peel', name: 'Melon Peel', icon: '🍈', kind: 'drop', blurb: 'Drop a slippery peel' },
  { id: 'triple-peel', name: 'Peel Trio', icon: '🍉', kind: 'drop3', blurb: 'Three peels to drop' },
  { id: 'seeker', name: 'Seeker Seed', icon: '🌰', kind: 'seeker', blurb: 'Homes to the kart ahead' },
  { id: 'triple-seeker', name: 'Seed Storm', icon: '🌻', kind: 'seeker3', blurb: 'Three seeker seeds' },
  { id: 'star', name: 'Comet Star', icon: '⭐', kind: 'star', blurb: 'Invincible, and fast' },
  { id: 'lightning', name: 'Storm Bell', icon: '⚡', kind: 'lightning', blurb: 'Shrinks every rival' },
  { id: 'magnet', name: 'Coin Magnet', icon: '🧲', kind: 'magnet', blurb: 'Pulls coins to you' },
  { id: 'feather', name: 'Gale Feather', icon: '🪶', kind: 'feather', blurb: 'Hop and glide a shortcut' },
  { id: 'ink', name: 'Ink Squid', icon: '🦑', kind: 'ink', blurb: 'Splatters rival screens' },
  { id: 'horn', name: 'Harbor Horn', icon: '📯', kind: 'horn', blurb: 'Blasts karts nearby' },
  { id: 'bomb', name: 'Pumpkin Bomb', icon: '🎃', kind: 'bomb', blurb: 'A rolling blast ahead' },
  { id: 'ghost', name: 'Ghost Lantern', icon: '🏮', kind: 'ghost', blurb: 'Steals a rival item' },
  { id: 'wings', name: 'Paper Wings', icon: '🪽', kind: 'wings', blurb: 'Float over slow ground' },
  { id: 'anchor', name: 'Anchor Drop', icon: '⚓', kind: 'anchor', blurb: 'Slows the leader' },
  { id: 'rainbow', name: 'Rainbow Ribbon', icon: '🌈', kind: 'rainbow', blurb: 'Boost + shield + coins' },
];
export const MODES = [
  { id: 'gp', name: 'Grand Prix', icon: '🏆', blurb: '4 tracks, points across a cup' },
  { id: 'single', name: 'Single Race', icon: '🏁', blurb: 'One track, 12 karts, first wins' },
  { id: 'trial', name: 'Time Trial', icon: '⏱️', blurb: 'You, the clock, your best ghost' },
  { id: 'battle', name: 'Balloon Battle', icon: '🎈', blurb: 'Pop rival balloons with items' },
  { id: 'elimination', name: 'Elimination', icon: '💥', blurb: 'Last kart each lap is out' },
  { id: 'daily', name: 'Daily Seed', icon: '📅', blurb: 'Today\u2019s seeded cup challenge' },
];
export const COUNTS = {
  tracks: TRACKS.length, cups: CUPS.length, racers: RACERS.length,
  karts: KARTS.length, items: ITEMS.length, modes: MODES.length,
  grid: 12, itemBoxesPerTrack: 24, coinsPerTrack: 60,
};
export function itemForPosition(rng, position, total) {
  const back = total <= 1 ? 1 : (position - 1) / (total - 1); // 0 leader, 1 last
  const pool = ITEMS.map((item, i) => {
    let weight = 10;
    if (item.kind === 'lightning' || item.kind === 'rainbow') weight = back > 0.55 ? 7 : 0.4;
    else if (item.kind === 'star' || item.kind === 'boost3') weight = 3 + back * 12;
    else if (item.kind === 'peel' || item.kind === 'shield') weight = 14 - back * 6;
    else if (item.kind === 'seeker' || item.kind === 'bomb') weight = 5 + back * 8;
    return { item, weight, i };
  });
  let sum = pool.reduce((s, p) => s + p.weight, 0);
  let roll = rng() * sum;
  for (const p of pool) { roll -= p.weight; if (roll <= 0) return p.item; }
  return pool[0].item;
}
