// Neon Orchard Grand Prix — race state, kart physics, AI drivers, items,
// laps/positions and the six modes. Rendering lives in render.js.
import { COUNTS, CUPS, ITEMS, KARTS, MODES, RACERS, TRACKS, itemForPosition, mulberry32 } from './data.js';
import { buildTrack, gridSlot, locateOnTrack, ROAD_HALF } from './track.js';
import { drawMenu, drawRace, drawResults, fmtTime } from './render.js';
import { ensureAudio, setEngine, sfx, stopEngine } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();

const state = {
  screen: 'menu', time: 0, buttons: [],
  modeId: 'gp', trackId: TRACKS[0].id, racerIndex: 0, kartIndex: 0,
  race: null, cupPoints: {}, cupRaceIndex: 0, best: '',
};
try {
  const saved = JSON.parse(localStorage.getItem('neon-orchard') || '{}');
  if (saved.best) state.best = saved.best;
} catch { /* fresh profile */ }
const keys = new Set();
let mouseDown = false, mouseX = 0, mouseY = 0;
window.addEventListener('keydown', (e) => {
  keys.add(e.code); ensureAudio();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'Space') useItem(state.race?.karts[0]);
  if (e.code === 'KeyR') respawn(state.race?.karts[0]);
  if (e.code === 'Escape' && state.screen !== 'menu') { state.screen = 'menu'; stopEngine(); }
  if (e.code === 'Enter' && state.screen === 'menu') startRace();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio(); mouseDown = true; mouseX = e.clientX; mouseY = e.clientY;
  for (const b of state.buttons) {
    if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) {
      handleButton(b); return;
    }
  }
  if (state.screen === 'race') useItem(state.race.karts[0]);
});
window.addEventListener('pointerup', () => { mouseDown = false; });
function handleButton(b) {
  sfx.click();
  if (b.action === 'mode') state.modeId = b.value;
  else if (b.action === 'track') state.trackId = b.value;
  else if (b.action === 'racer') state.racerIndex = b.value;
  else if (b.action === 'kart') state.kartIndex = b.value;
  else if (b.action === 'start') startRace();
  else if (b.action === 'menu') { state.screen = 'menu'; stopEngine(); }
  else if (b.action === 'next') {
    if (state.race.nextTrack) { state.trackId = state.race.nextTrack.id; startRace(true); }
    else startRace();
  }
}
const POINTS = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
function makeKart(racer, kartDef, slot, track, isPlayer, rng) {
  const g = gridSlot(track, slot);
  return {
    racer, kartDef, isPlayer, slot, seed: rng() * 10,
    x: g.x, y: g.y, angle: g.angle, vx: 0, vy: 0,
    trackIndex: track.atDistance(g.dist, g.lateral).index, lateral: g.lateral,
    along: ((g.dist % track.totalLength) + track.totalLength) % track.totalLength,
    progress: g.dist, lap: 1, lapStart: 0, bestLap: Infinity, lastLapAt: 0,
    position: slot + 1, coins: 0, item: null, itemCharges: 0, roulette: 0,
    boostTimer: 0, shieldTimer: 0, starTimer: 0, shrinkTimer: 0, spinTimer: 0,
    magnetTimer: 0, wingsTimer: 0, inkTimer: 0, slowTimer: 0,
    drifting: false, driftDir: 0, driftCharge: 0, finished: false, finishTime: 0,
    eliminated: false, balloons: null, lane: (rng() - 0.5) * 90, aiItemTimer: 2 + rng() * 5,
    offRoad: false, wrongWay: false,
  };
}
export function startRace(continueCup = false) {
  ensureAudio();
  const mode = MODES.find((m) => m.id === state.modeId) || MODES[0];
  let trackDef = TRACKS.find((t) => t.id === state.trackId) || TRACKS[0];
  if (mode.id === 'daily') {
    const day = Math.floor(Date.now() / 86400000);
    trackDef = TRACKS[day % TRACKS.length]; state.trackId = trackDef.id;
  }
  if ((mode.id === 'gp' || mode.id === 'daily') && !continueCup) {
    state.cupPoints = {}; state.cupRaceIndex = trackDef.indexInCup;
  }
  const track = buildTrack(trackDef);
  const rng = mulberry32(trackDef.seed * 7 + 13);
  const playerRacer = RACERS[state.racerIndex];
  const rivals = RACERS.filter((r) => r.id !== playerRacer.id)
    .sort((a, b) => mulberry32(a.id.length * 91 + trackDef.seed)() - 0.5).slice(0, 11);
  const grid = mode.id === 'trial' ? [playerRacer] : [playerRacer, ...rivals];
  const karts = grid.map((racer, i) => {
    const kartDef = i === 0 ? KARTS[state.kartIndex] : KARTS[Math.floor(rng() * KARTS.length)];
    // Player starts mid-grid so the whole field is visible at the lights.
    const slot = i === 0 ? 5 : (i <= 5 ? i - 1 : i);
    return makeKart(racer, kartDef, mode.id === 'trial' ? 0 : slot, track, i === 0, rng);
  });
  if (mode.id === 'battle') karts.forEach((k) => { k.balloons = 3; });
  let ghost = null, ghostData = null;
  if (mode.id === 'trial') {
    try { ghostData = JSON.parse(localStorage.getItem(`neon-ghost-${trackDef.id}`) || 'null'); } catch { ghostData = null; }
    if (ghostData?.frames?.length) ghost = { ...karts[0], racer: { ...playerRacer, color: '#ffffff' }, isPlayer: false, balloons: null };
  }
  state.race = {
    mode, track, karts, standings: [...karts], time: 0, countdown: 3.2,
    laps: mode.id === 'battle' ? 99 : trackDef.laps,
    drops: [], projectiles: [], particles: [], message: '', messageTimer: 0,
    camera: null, zoom: 1, wrongWay: false, points: { ...state.cupPoints },
    nextTrack: null, ghost, ghostData, ghostFrames: [], ghostClock: 0,
    battleTimer: 150, eliminationLap: 1, finishedAt: 0, rng,
  };
  state.screen = 'race';
  updateStandings();
}
function respawn(kart) {
  if (!kart || state.screen !== 'race') return;
  const track = state.race.track;
  const p = track.atDistance(kart.progress, 0);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle; kart.vx = 0; kart.vy = 0;
  kart.trackIndex = p.index; kart.spinTimer = 0;
}
function burst(x, y, color, count = 14, speed = 160) {
  const race = state.race; if (!race) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
    race.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 5, color, life: 0.7 });
  }
}
function giveItem(kart) {
  const race = state.race;
  kart.roulette = kart.isPlayer ? 0.9 : 0.4;
  kart.pendingItem = itemForPosition(race.rng, kart.position, race.karts.length);
  if (kart.isPlayer) sfx.itemBox();
}
function applyBoost(kart, seconds, power = 1) {
  kart.boostTimer = Math.max(kart.boostTimer, seconds);
  kart.boostPower = power;
  if (kart.isPlayer) sfx.boost();
}
function hitKart(kart, source) {
  if (kart.starTimer > 0 || kart.finished || kart.eliminated) return false;
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0; burst(kart.x, kart.y, '#7ee8fa', 18);
    if (kart.isPlayer) sfx.shield();
    return false;
  }
  kart.spinTimer = 1.15;
  kart.vx *= 0.25; kart.vy *= 0.25;
  burst(kart.x, kart.y, '#ffe66d', 20);
  if (kart.balloons !== null && kart.balloons > 0) {
    kart.balloons--; if (kart.isPlayer || source?.isPlayer) sfx.pop();
    if (kart.balloons <= 0) kart.eliminated = true;
  }
  if (kart.isPlayer) sfx.spin();
  return true;
}
function useItem(kart) {
  const race = state.race;
  if (!race || !kart || !kart.item || race.countdown > 0 || kart.spinTimer > 0) return;
  const item = kart.item;
  kart.itemCharges--;
  if (kart.itemCharges <= 0) kart.item = null;
  const ahead = race.standings.find((k) => k !== kart && k.progress > kart.progress && !k.eliminated);
  const leader = race.standings.find((k) => !k.eliminated);
  switch (item.kind) {
    case 'boost': applyBoost(kart, 1.5); break;
    case 'boost3': applyBoost(kart, 1.4); break;
    case 'shield': kart.shieldTimer = 9; if (kart.isPlayer) sfx.shield(); break;
    case 'drop': case 'drop3':
      race.drops.push({ x: kart.x - Math.cos(kart.angle) * 42, y: kart.y - Math.sin(kart.angle) * 42, icon: item.icon, owner: kart, age: 0 });
      break;
    case 'seeker': case 'seeker3':
      race.projectiles.push({ x: kart.x, y: kart.y, angle: kart.angle, speed: 560, icon: item.icon, owner: kart, target: ahead, kind: 'seeker', life: 7 });
      break;
    case 'bomb':
      race.projectiles.push({ x: kart.x, y: kart.y, angle: kart.angle, speed: 430, icon: item.icon, owner: kart, target: null, kind: 'bomb', life: 4 });
      break;
    case 'star': kart.starTimer = 7; applyBoost(kart, 3, 0.8); break;
    case 'lightning':
      for (const k of race.karts) if (k !== kart && k.starTimer <= 0) { k.shrinkTimer = 5; k.vx *= 0.5; k.vy *= 0.5; }
      burst(kart.x, kart.y, '#ffe66d', 30, 260); if (kart.isPlayer) sfx.lightning();
      break;
    case 'magnet': kart.magnetTimer = 10; break;
    case 'feather': applyBoost(kart, 1.1, 1.2); kart.wingsTimer = 3; break;
    case 'wings': kart.wingsTimer = 8; break;
    case 'ink':
      for (const k of race.karts) if (k !== kart) k.inkTimer = 4;
      break;
    case 'horn':
      for (const k of race.karts) if (k !== kart && Math.hypot(k.x - kart.x, k.y - kart.y) < 170) hitKart(k, kart);
      burst(kart.x, kart.y, '#ffffff', 26, 240);
      break;
    case 'ghost': {
      const victim = race.karts.find((k) => k !== kart && k.item);
      if (victim) { kart.item = victim.item; kart.itemCharges = victim.itemCharges; victim.item = null; victim.itemCharges = 0; }
      else applyBoost(kart, 1);
      break;
    }
    case 'anchor': if (leader && leader !== kart) leader.slowTimer = 4; else applyBoost(kart, 1); break;
    case 'rainbow':
      applyBoost(kart, 2.2, 1.2); kart.shieldTimer = 8; kart.coins += 5; kart.magnetTimer = 6;
      burst(kart.x, kart.y, '#ff7ab6', 34, 280);
      break;
    default: applyBoost(kart, 1);
  }
}
function playerControls(dt) {
  const kart = state.race.karts[0];
  const up = keys.has('KeyW') || keys.has('ArrowUp');
  const down = keys.has('KeyS') || keys.has('ArrowDown');
  let steer = (keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0) + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
  let throttle = up ? 1 : down ? -0.55 : 0;
  if (mouseDown && state.screen === 'race') {
    // Hold the mouse: steer toward the pointer and drive.
    const dx = mouseX - W / 2, dy = mouseY - H / 2;
    if (Math.hypot(dx, dy) > 40) {
      let diff = Math.atan2(dy, dx) - kart.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, diff * 1.6));
      throttle = 1;
    }
  }
  return { throttle, steer, drift: keys.has('ShiftLeft') || keys.has('ShiftRight') };
}
function aiControls(kart, dt) {
  const race = state.race, track = race.track;
  const speed = Math.hypot(kart.vx, kart.vy);
  const lookahead = 150 + speed * 0.55;
  const lane = Math.sin(race.time * 0.35 + kart.seed * 4) * 42 + kart.lane * 0.4;
  const target = track.atDistance(kart.progress + lookahead, lane);
  let diff = Math.atan2(target.y - kart.y, target.x - kart.x) - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.1));
  const corner = Math.min(1, Math.abs(diff) * 1.15);
  let throttle = 1 - corner * 0.55;
  if (kart.offRoad) throttle = 1;
  kart.aiItemTimer -= dt;
  if (kart.item && kart.aiItemTimer <= 0) { useItem(kart); kart.aiItemTimer = 3 + race.rng() * 6; }
  return { throttle, steer, drift: Math.abs(diff) > 0.55 && speed > 260 && kart.racer.driftLove > 0.35 };
}
function stepKart(kart, controls, dt) {
  const race = state.race;
  for (const key of ['boostTimer', 'shieldTimer', 'starTimer', 'shrinkTimer', 'magnetTimer', 'wingsTimer', 'inkTimer', 'slowTimer']) {
    kart[key] = Math.max(0, kart[key] - dt);
  }
  if (kart.roulette > 0) {
    kart.roulette -= dt;
    if (kart.isPlayer && Math.random() < 0.35) sfx.roulette();
    if (kart.roulette <= 0 && kart.pendingItem) {
      kart.item = kart.pendingItem;
      kart.itemCharges = kart.item.kind.endsWith('3') ? 3 : 1;
      kart.pendingItem = null;
    }
  }
  const forwardX = Math.cos(kart.angle), forwardY = Math.sin(kart.angle);
  let forwardSpeed = kart.vx * forwardX + kart.vy * forwardY;
  const speed = Math.hypot(kart.vx, kart.vy);
  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.angle += dt * 11;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
  } else if (race.countdown <= 0 && !kart.eliminated) {
    const handling = 0.75 + kart.kartDef.handling * 0.055;
    const turnBase = 2.05 * handling * Math.min(1, Math.abs(forwardSpeed) / 190 + 0.22);
    const wantDrift = controls.drift && Math.abs(controls.steer) > 0.25 && forwardSpeed > 230;
    if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftDir = Math.sign(controls.steer); kart.driftCharge = 0; if (kart.isPlayer) sfx.drift(); }
    if (kart.drifting) {
      kart.angle += kart.driftDir * turnBase * 1.28 * dt * (0.72 + Math.abs(controls.steer) * 0.5);
      kart.driftCharge = Math.min(1.4, kart.driftCharge + dt * 0.55);
      if (Math.random() < 0.6) burst(kart.x, kart.y, kart.driftCharge > 0.85 ? '#ff5d8f' : '#7ee8fa', 1, 60);
      if (!controls.drift || forwardSpeed < 130) {
        if (kart.driftCharge > 0.45) applyBoost(kart, 0.7 + kart.driftCharge * 0.8, 1);
        kart.drifting = false; kart.driftCharge = 0;
      }
    } else {
      kart.angle += controls.steer * turnBase * dt * (forwardSpeed < -10 ? -1 : 1);
    }
    const maxSpeed = (395 + kart.kartDef.speed * 17) * (kart.isPlayer ? 1 : kart.racer.skill)
      * (kart.shrinkTimer > 0 ? 0.62 : 1) * (kart.slowTimer > 0 ? 0.68 : 1);
    const accel = (300 + kart.kartDef.accel * 34) * (kart.isPlayer ? 1 : kart.racer.skill);
    if (controls.throttle > 0 && forwardSpeed < maxSpeed) {
      kart.vx += forwardX * accel * controls.throttle * dt;
      kart.vy += forwardY * accel * controls.throttle * dt;
    } else if (controls.throttle < 0) {
      kart.vx += forwardX * accel * controls.throttle * dt;
      kart.vy += forwardY * accel * controls.throttle * dt;
    }
    if (kart.boostTimer > 0) {
      const boostAccel = 720 * (kart.boostPower || 1);
      kart.vx += forwardX * boostAccel * dt;
      kart.vy += forwardY * boostAccel * dt;
      if (Math.random() < 0.8) burst(kart.x - forwardX * 30, kart.y - forwardY * 30, '#ff9f43', 1, 40);
    }
  }
  // Grip: kill lateral velocity (less while drifting), drag, off-road slowdown.
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  const fSpeed = kart.vx * fx + kart.vy * fy;
  const lSpeed = -kart.vx * fy + kart.vy * fx;
  const grip = kart.drifting ? 2.1 : 8.5;
  const keptLateral = lSpeed * Math.exp(-grip * dt);
  kart.vx = fx * fSpeed - fy * keptLateral;
  kart.vy = fy * fSpeed + fx * keptLateral;
  let drag = kart.offRoad && kart.wingsTimer <= 0 ? 1.55 : 0.32;
  if (kart.starTimer > 0) drag = 0.12;
  const dragFactor = Math.exp(-drag * dt);
  kart.vx *= dragFactor; kart.vy *= dragFactor;
  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  const prevAlong = kart.along;
  locateOnTrack(race.track, kart);
  let delta = kart.along - prevAlong;
  const L = race.track.totalLength;
  if (delta > L / 2) delta -= L;
  if (delta < -L / 2) delta += L;
  if (race.countdown <= 0) kart.progress += delta;
  const newLap = Math.max(1, Math.floor(kart.progress / L) + 1);
  if (newLap > kart.lap && kart.progress > 0) {
    const lapTime = race.time - kart.lastLapAt;
    if (kart.lap >= 1 && lapTime > 5) kart.bestLap = Math.min(kart.bestLap, lapTime);
    kart.lastLapAt = race.time;
    if (kart.isPlayer && race.mode.id !== 'battle') {
      sfx.lap();
      showMessage(newLap > race.laps ? '🏁 FINISH!' : newLap === race.laps ? '🔔 FINAL LAP!' : `LAP ${newLap}`, 1.6);
    }
    if (race.mode.id === 'elimination' && kart.position === 1) eliminateLast();
  }
  kart.lap = newLap;
  kart.wrongWay = fSpeed < -30 || (speed > 90 && delta < -0.4 && race.countdown <= 0);
  // hazards
  for (const hz of race.track.hazards) {
    if (Math.hypot(kart.x - hz.x, kart.y - hz.y) < hz.r && kart.wingsTimer <= 0 && kart.starTimer <= 0) {
      if (hz.kind === 'oil' && kart.spinTimer <= 0 && speed > 170) hitKart(kart, null);
      else { kart.vx *= Math.exp(-2.2 * dt); kart.vy *= Math.exp(-2.2 * dt); }
    }
  }
  for (const pad of race.track.boostPads) {
    if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 52 && race.countdown <= 0) applyBoost(kart, 0.85, 0.95);
  }
  for (const box of race.track.itemBoxes) {
    if (box.active && !kart.item && kart.roulette <= 0 && Math.hypot(kart.x - box.x, kart.y - box.y) < 46) {
      box.active = false; box.timer = 4; giveItem(kart);
    }
  }
  for (const coin of race.track.coins) {
    if (coin.taken) continue;
    const d = Math.hypot(kart.x - coin.x, kart.y - coin.y);
    if (kart.magnetTimer > 0 && d < 190 && d > 1) {
      coin.x += (kart.x - coin.x) * dt * 5; coin.y += (kart.y - coin.y) * dt * 5;
    }
    if (d < 40) {
      coin.taken = true; coin.timer = 9; kart.coins++;
      if (kart.isPlayer) sfx.coin();
      burst(coin.x, coin.y, '#ffd94d', 6, 90);
    }
  }
  if (!kart.finished && race.mode.id !== 'battle' && kart.progress >= race.laps * L) {
    kart.finished = true; kart.finishTime = race.time;
    if (kart.isPlayer) finishRace();
  }
}
function eliminateLast() {
  const race = state.race;
  const alive = race.standings.filter((k) => !k.eliminated && !k.finished);
  if (alive.length <= 1) return;
  const last = alive[alive.length - 1];
  last.eliminated = true;
  burst(last.x, last.y, '#ff4757', 30, 240);
  showMessage(`💥 ${last.racer.name} ELIMINATED!`, 1.8);
  if (last.isPlayer) finishRace();
}
function showMessage(text, seconds = 1.5, size = 58) {
  if (!state.race) return;
  state.race.message = text; state.race.messageTimer = seconds; state.race.messageSize = size;
}
function updateStandings() {
  const race = state.race;
  race.standings = [...race.karts].sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if (race.mode.id === 'battle') return (b.balloons - a.balloons) || (b.progress - a.progress);
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    return b.progress - a.progress;
  });
  race.standings.forEach((kart, i) => { kart.position = i + 1; });
}
function finishRace() {
  const race = state.race;
  if (state.screen === 'results') return;
  updateStandings();
  const player = race.karts[0];
  if (!player.finishTime) player.finishTime = race.time;
  if (race.mode.id === 'gp' || race.mode.id === 'daily') {
    race.standings.forEach((kart, i) => {
      state.cupPoints[kart.racer.id] = (state.cupPoints[kart.racer.id] || 0) + (POINTS[i] || 1);
    });
    race.points = { ...state.cupPoints };
    const cup = CUPS[race.track.def.cupIndex];
    const nextIndex = race.track.def.indexInCup + 1;
    race.nextTrack = nextIndex < cup.tracks.length ? cup.tracks[nextIndex] : null;
  }
  if (race.mode.id === 'trial') {
    const key = `neon-ghost-${race.track.def.id}`;
    const prev = race.ghostData;
    if (!prev || race.time < prev.time) {
      try { localStorage.setItem(key, JSON.stringify({ time: race.time, frames: race.ghostFrames })); } catch { /* storage full */ }
    }
  }
  const summary = `Best: ${race.track.def.name} P${player.position} in ${fmtTime(player.finishTime)} · ${COUNTS.tracks} tracks to conquer`;
  state.best = summary;
  try { localStorage.setItem('neon-orchard', JSON.stringify({ best: summary })); } catch { /* ignore */ }
  sfx.fanfare(); stopEngine();
  state.screen = 'results';
}
function stepRace(dt) {
  const race = state.race;
  if (race.messageTimer > 0) { race.messageTimer -= dt; if (race.messageTimer <= 0) race.message = ''; }
  if (race.countdown > 0) {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(Math.max(0, race.countdown));
    if (after !== before) sfx.count(after === 0);
    if (race.countdown <= 0) { race.countdown = 0; showMessage('GO! 🏁', 0.9, 84); }
  } else {
    race.time += dt;
    if (race.mode.id === 'battle') {
      race.battleTimer -= dt;
      if (race.battleTimer <= 0 || race.karts[0].balloons <= 0) { finishRace(); return; }
    }
  }
  for (const kart of race.karts) {
    if (kart.eliminated) continue;
    const controls = kart.isPlayer ? playerControls(dt) : aiControls(kart, dt);
    stepKart(kart, controls, dt);
    if (state.screen !== 'race') return;
  }
  // kart-vs-kart bumps and star contact
  for (let i = 0; i < race.karts.length; i++) for (let j = i + 1; j < race.karts.length; j++) {
    const a = race.karts[i], b = race.karts[j];
    if (a.eliminated || b.eliminated) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 52) {
      const push = (52 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      if (a.starTimer > 0) hitKart(b, a);
      if (b.starTimer > 0) hitKart(a, b);
    }
  }
  for (const drop of race.drops) {
    drop.age += dt;
    for (const kart of race.karts) {
      if (kart === drop.owner && drop.age < 1.2) continue;
      if (!kart.eliminated && Math.hypot(kart.x - drop.x, kart.y - drop.y) < 38) {
        hitKart(kart, drop.owner); drop.dead = true; break;
      }
    }
  }
  race.drops = race.drops.filter((d) => !d.dead && d.age < 45);
  for (const proj of race.projectiles) {
    proj.life -= dt;
    if (proj.kind === 'seeker' && proj.target && !proj.target.eliminated) {
      const want = Math.atan2(proj.target.y - proj.y, proj.target.x - proj.x);
      let diff = want - proj.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      proj.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
    }
    proj.x += Math.cos(proj.angle) * proj.speed * dt;
    proj.y += Math.sin(proj.angle) * proj.speed * dt;
    for (const kart of race.karts) {
      if (kart === proj.owner || kart.eliminated) continue;
      if (Math.hypot(kart.x - proj.x, kart.y - proj.y) < 44) {
        hitKart(kart, proj.owner); proj.life = 0;
        burst(proj.x, proj.y, '#ff9f43', 22, 220);
        break;
      }
    }
  }
  race.projectiles = race.projectiles.filter((p) => p.life > 0);
  for (const box of race.track.itemBoxes) {
    if (!box.active) { box.timer -= dt; if (box.timer <= 0) box.active = true; }
  }
  for (const coin of race.track.coins) {
    if (coin.taken) { coin.timer -= dt; if (coin.timer <= 0) coin.taken = false; }
  }
  for (const p of race.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; }
  race.particles = race.particles.filter((p) => p.life > 0);
  updateStandings();
  const player = race.karts[0];
  race.wrongWay = player.wrongWay && race.countdown <= 0;
  if (race.mode.id === 'trial') {
    race.ghostClock += dt;
    if (race.ghostClock > 0.12 && race.countdown <= 0) {
      race.ghostClock = 0;
      race.ghostFrames.push([Math.round(player.x), Math.round(player.y), Math.round(player.angle * 100) / 100]);
    }
    if (race.ghost && race.ghostData) {
      const idx = Math.min(race.ghostData.frames.length - 1, Math.floor(race.time / 0.12));
      const frame = race.ghostData.frames[Math.max(0, idx)];
      if (frame) { race.ghost.x = frame[0]; race.ghost.y = frame[1]; race.ghost.angle = frame[2]; }
    }
  }
  setEngine(Math.hypot(player.vx, player.vy) / 620, state.screen === 'race');
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; state.time += dt;
  if (state.screen === 'race' && !state.race.frozen) stepRace(dt);
  if (state.screen === 'menu') drawMenu(ctx, W, H, state);
  else if (state.screen === 'race') drawRace(ctx, W, H, state);
  else if (state.screen === 'results') drawResults(ctx, W, H, state);
  requestAnimationFrame(frame);
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot, state, { startRace, updateStandings, finishRace, showMessage });
window.__neonOrchard = {
  state, counts: COUNTS, startRace,
  get screen() { return state.screen; },
};
requestAnimationFrame(frame);
