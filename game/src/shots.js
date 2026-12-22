// Deterministic screenshot staging (?shot=grid|menu|race|finish).
// Each scene is the real game state, arranged so a still frame shows the
// track, the 12-kart grid, item boxes, the lap counter and the finish.
import { ITEMS } from './data.js';

function place(race, kart, dist, lateral, speed = 0) {
  const p = race.track.atDistance(dist, lateral);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.trackIndex = p.index; kart.lateral = lateral;
  kart.along = ((dist % race.track.totalLength) + race.track.totalLength) % race.track.totalLength;
  kart.progress = dist;
  kart.lap = Math.max(1, Math.floor(dist / race.track.totalLength) + 1);
  kart.vx = Math.cos(p.angle) * speed; kart.vy = Math.sin(p.angle) * speed;
  kart.offRoad = false;
}
export function stageShot(name, state, api) {
  if (name === 'menu') { state.screen = 'menu'; return; }
  state.modeId = 'gp'; state.trackId = 'track-0-0';
  api.startRace();
  const race = state.race;
  race.frozen = true;
  const L = race.track.totalLength;
  if (name === 'grid') {
    race.countdown = 0.5;
    const focus = race.track.atDistance(-215, 0);
    race.camera = { x: focus.x, y: focus.y };
    race.zoom = 0.8;
    race.karts[0].item = ITEMS[0]; race.karts[0].itemCharges = 1;
    race.message = '';
  } else if (name === 'race') {
    race.countdown = 0; race.time = 74.6;
    const base = L + L * 0.08 - 330;
    race.karts.forEach((kart, i) => {
      place(race, kart, base - i * 95 + (i % 3) * 30, [-46, 0, 46, -24, 24][i % 5], 430 - i * 12);
      kart.coins = 12 - Math.min(11, i);
      kart.bestLap = 48.2 + i * 0.7;
      kart.lastLapAt = 26.4;
    });
    const player = race.karts[0];
    player.item = ITEMS.find((i) => i.id === 'seeker'); player.itemCharges = 1;
    player.boostTimer = 1.2; player.shieldTimer = 6; player.driftCharge = 0.92; player.drifting = true;
    race.camera = null; race.zoom = 1;
    const peel = race.track.atDistance(base + 150, -30);
    race.drops.push({ x: peel.x, y: peel.y, icon: '🍈', owner: race.karts[2], age: 2 });
    const seed = race.track.atDistance(base + 210, 34);
    race.projectiles.push({ x: seed.x, y: seed.y, angle: seed.angle, speed: 0, icon: '🌰', owner: player, target: null, kind: 'seeker', life: 9 });
    api.showMessage('LAP 2/3 · ITEM BOXES AHEAD!', 99, 40);
  } else if (name === 'finish') {
    race.countdown = 0; race.time = 151.3;
    race.karts.forEach((kart, i) => {
      place(race, kart, race.laps * L - i * 140, [-40, 40, 0][i % 3], 300);
      kart.finished = i < 3; kart.finishTime = 151.3 + i * 1.8;
      kart.bestLap = 47.9 + i * 0.8; kart.coins = 18 - i;
    });
    race.karts[0].item = ITEMS.find((i) => i.id === 'rainbow'); race.karts[0].itemCharges = 1;
    api.updateStandings();
    api.finishRace();
    for (let i = 0; i < 70; i++) {
      race.particles.push({
        x: race.karts[0].x + (Math.random() - 0.5) * 700,
        y: race.karts[0].y + (Math.random() - 0.5) * 420,
        vx: 0, vy: 0, r: 4 + Math.random() * 6,
        color: ['#ffd94d', '#ff5d8f', '#7ee8fa', '#7bed9f'][i % 4], life: 1,
      });
    }
  }
  api.updateStandings();
}
