// Canvas rendering: menu atlas, top-down track, karts, items, HUD, results.
import { COUNTS, CUPS, ITEMS, KARTS, MODES, RACERS } from './data.js';
import { ROAD_HALF } from './track.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, fill = 'rgba(16,20,38,.86)') {
  roundRect(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; ctx.stroke();
}
export function drawMenu(ctx, W, H, state) {
  state.buttons = [];
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#14264a'); grad.addColorStop(0.55, '#1d3a2a'); grad.addColorStop(1, '#4a1f3d');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.fillStyle = `hsla(${(i * 47) % 360} 90% 75% / .5)`;
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill();
  }
  text(ctx, '🍊 NEON ORCHARD GRAND PRIX', W / 2, 38, 40, '#ffe66d', 'center', 900);
  text(ctx, `${COUNTS.tracks} tracks · ${COUNTS.cups} cups · ${COUNTS.racers} racers · ${COUNTS.karts} karts · ${COUNTS.items} items · ${COUNTS.modes} modes · 12-kart grids`,
    W / 2, 76, 21, '#ffffff', 'center', 800);
  // Modes (left)
  panel(ctx, 18, 98, 252, 470);
  text(ctx, 'MODES', 34, 122, 20, '#7ee8fa');
  MODES.forEach((mode, i) => {
    const y = 142 + i * 62, sel = state.modeId === mode.id;
    roundRect(ctx, 30, y, 228, 54, 12);
    ctx.fillStyle = sel ? '#ffd94d' : 'rgba(255,255,255,.10)'; ctx.fill();
    text(ctx, `${mode.icon} ${mode.name}`, 42, y + 18, 19, sel ? '#20243a' : '#fff');
    text(ctx, mode.blurb, 42, y + 39, 12.5, sel ? '#4a4a5e' : '#cfd8ff', 'left', 600);
    state.buttons.push({ x: 30, y, w: 228, h: 54, action: 'mode', value: mode.id });
  });
  roundRect(ctx, 30, 522, 228, 40, 12); ctx.fillStyle = '#ff5d8f'; ctx.fill();
  text(ctx, '▶  START RACE', 144, 543, 22, '#fff', 'center', 900);
  state.buttons.push({ x: 30, y: 522, w: 228, h: 40, action: 'start' });
  // Cups and tracks (middle)
  panel(ctx, 284, 98, 560, 470);
  text(ctx, '8 CUPS · 32 TRACKS  (click a track)', 300, 122, 20, '#7ee8fa');
  CUPS.forEach((cup, ci) => {
    const y = 142 + ci * 52;
    text(ctx, cup.name.replace(' Cup', ''), 300, y + 20, 15, cup.biome.accent);
    cup.tracks.forEach((track, ti) => {
      const x = 386 + ti * 112, sel = state.trackId === track.id;
      roundRect(ctx, x, y, 106, 44, 10);
      ctx.fillStyle = sel ? '#ffd94d' : cup.biome.ground; ctx.fill();
      ctx.strokeStyle = sel ? '#fff' : 'rgba(255,255,255,.25)'; ctx.stroke();
      const words = track.name.split(' ');
      text(ctx, words.slice(0, -1).join(' ') || track.name, x + 53, y + 15, 12, sel ? '#20243a' : '#fff', 'center', 800);
      text(ctx, `${words[words.length - 1]} · ${track.laps} laps`, x + 53, y + 32, 11, sel ? '#4a4a5e' : '#e8ecff', 'center', 600);
      state.buttons.push({ x, y, w: 106, h: 44, action: 'track', value: track.id });
    });
  });
  // Racers + karts + items (right)
  panel(ctx, 858, 98, 404, 470);
  text(ctx, `36 RACERS — you are ${RACERS[state.racerIndex].name}`, 874, 122, 19, '#7ee8fa');
  RACERS.forEach((racer, i) => {
    const x = 874 + (i % 12) * 32, y = 140 + Math.floor(i / 12) * 34;
    ctx.beginPath(); ctx.arc(x + 14, y + 14, 14, 0, 7);
    ctx.fillStyle = racer.color; ctx.fill();
    if (i === state.racerIndex) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); }
    text(ctx, racer.name[0], x + 14, y + 15, 14, '#20243a', 'center', 900);
    state.buttons.push({ x, y, w: 30, h: 30, action: 'racer', value: i });
  });
  text(ctx, `24 KARTS — ${KARTS[state.kartIndex].name}`, 874, 262, 19, '#7ee8fa');
  KARTS.forEach((kart, i) => {
    const x = 874 + (i % 8) * 48, y = 280 + Math.floor(i / 8) * 40;
    roundRect(ctx, x, y, 44, 34, 8);
    ctx.fillStyle = i === state.kartIndex ? '#ffd94d' : `hsl(${kart.hue} 65% 42%)`; ctx.fill();
    text(ctx, kart.name.split(' ')[0].slice(0, 6), x + 22, y + 12, 10.5, i === state.kartIndex ? '#20243a' : '#fff', 'center', 800);
    text(ctx, `S${kart.speed} A${kart.accel} H${kart.handling}`, x + 22, y + 26, 9.5, i === state.kartIndex ? '#4a4a5e' : '#e8ecff', 'center', 600);
    state.buttons.push({ x, y, w: 44, h: 34, action: 'kart', value: i });
  });
  text(ctx, '18 ITEMS', 874, 416, 19, '#7ee8fa');
  ITEMS.forEach((item, i) => {
    const x = 874 + (i % 9) * 43, y = 434 + Math.floor(i / 9) * 42;
    roundRect(ctx, x, y, 39, 38, 9); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    text(ctx, item.icon, x + 20, y + 20, 21, '#fff', 'center');
  });
  text(ctx, 'WASD / arrows drive · Shift drift · E or click item · R respawn', W / 2, 592, 18, '#e8ecff', 'center', 700);
  text(ctx, 'Drift through corners to charge a boost. Item boxes, coins and boost pads are on every track.',
    W / 2, 622, 16, '#aebaff', 'center', 600);
  if (state.best) text(ctx, state.best, W / 2, 652, 16, '#ffe66d', 'center', 700);
}
function drawKart(ctx, kart, time) {
  ctx.save(); ctx.translate(kart.x, kart.y); ctx.rotate(kart.angle);
  const shrink = kart.shrinkTimer > 0 ? 0.62 : 1;
  ctx.scale(shrink, shrink);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  roundRect(ctx, -24, -13, 52, 30, 10); ctx.fill();
  for (const [wx, wy] of [[-18, -17], [14, -17], [-18, 12], [14, 12]]) {
    ctx.fillStyle = '#191b22'; roundRect(ctx, wx, wy, 15, 8, 3); ctx.fill();
  }
  const body = ctx.createLinearGradient(-26, 0, 28, 0);
  body.addColorStop(0, `hsl(${kart.kartDef.hue} 78% 42%)`);
  body.addColorStop(1, `hsl(${kart.kartDef.hue} 88% 62%)`);
  ctx.fillStyle = body; roundRect(ctx, -26, -14, 54, 28, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = `hsl(${kart.kartDef.hue} 80% 30%)`;
  roundRect(ctx, -30, -16, 9, 32, 4); ctx.fill(); // spoiler
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(14, -10); ctx.lineTo(14, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = kart.racer.color; ctx.beginPath(); ctx.arc(-4, 0, 10.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#20243a'; ctx.beginPath(); ctx.arc(1, 0, 5, -1.1, 1.1); ctx.fill();
  if (kart.boostTimer > 0) {
    const flame = 22 + Math.sin(time * 40 + kart.seed) * 8;
    const fg = ctx.createLinearGradient(-30, 0, -30 - flame, 0);
    fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.5, '#ff9f43'); fg.addColorStop(1, 'rgba(255,71,87,0)');
    ctx.fillStyle = fg; ctx.beginPath();
    ctx.moveTo(-28, -7); ctx.lineTo(-30 - flame, 0); ctx.lineTo(-28, 7); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (kart.shieldTimer > 0 || kart.starTimer > 0) {
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 38 + Math.sin(time * 6) * 3, 0, 7);
    ctx.strokeStyle = kart.starTimer > 0 ? '#ffe66d' : '#7ee8fa'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = kart.starTimer > 0 ? 'rgba(255,230,109,.18)' : 'rgba(126,232,250,.16)'; ctx.fill();
  }
  if (kart.balloons !== null && kart.balloons !== undefined) {
    for (let i = 0; i < kart.balloons; i++) {
      const bx = kart.x - 18 + i * 18, by = kart.y - 46 + Math.sin(time * 3 + i) * 3;
      ctx.fillStyle = ['#ff5d8f', '#7ee8fa', '#ffe66d'][i % 3];
      ctx.beginPath(); ctx.ellipse(bx, by, 10, 13, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx, by + 13); ctx.lineTo(kart.x, kart.y - 12); ctx.stroke();
    }
  }
}
export function drawRace(ctx, W, H, state) {
  const race = state.race, track = race.track, biome = track.def.biome;
  const player = race.karts[0];
  const focus = race.camera || player;
  const scale = Math.min(W / 1180, H / 700) * (race.zoom || 1);
  ctx.fillStyle = biome.ground; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(scale, scale); ctx.translate(-focus.x, -focus.y);
  const viewR = Math.max(W, H) / scale;
  // mow stripes
  ctx.fillStyle = biome.ground2;
  const stripe = 180;
  const x0 = Math.floor((focus.x - viewR) / stripe) * stripe;
  for (let x = x0; x < focus.x + viewR; x += stripe * 2) ctx.fillRect(x, focus.y - viewR, stripe, viewR * 2);
  for (const deco of track.decorations) {
    if (Math.abs(deco.x - focus.x) > viewR || Math.abs(deco.y - focus.y) > viewR) continue;
    ctx.save(); ctx.translate(deco.x, deco.y); ctx.scale(deco.scale, deco.scale);
    if (biome.deco === 'buoy' || biome.deco === 'star') {
      ctx.fillStyle = biome.accent; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4, -4, 4, 0, 7); ctx.fill();
    } else if (biome.deco === 'lollipop') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = ['#ff5d8f', '#7ee8fa', '#ffe66d', '#b48cff'][deco.variant];
      ctx.beginPath(); ctx.arc(0, -12, 17, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(5, 16, 24, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = biome.deco === 'rock' ? '#6e4a42' : biome.deco === 'cactus' ? '#2e7d4f' : '#1f5c36';
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
      ctx.fillStyle = biome.accent; ctx.beginPath(); ctx.arc(-8, -8, 6, 0, 7); ctx.arc(9, 4, 5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  const path = () => {
    ctx.beginPath();
    track.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = biome.edge; ctx.lineWidth = ROAD_HALF * 2 + 26; ctx.stroke();
  path(); ctx.strokeStyle = '#e8e8f2'; ctx.lineWidth = ROAD_HALF * 2 + 14; ctx.stroke();
  path(); ctx.setLineDash([46, 46]); ctx.strokeStyle = '#ff4757'; ctx.lineWidth = ROAD_HALF * 2 + 14; ctx.stroke();
  ctx.setLineDash([]);
  path(); ctx.strokeStyle = biome.road; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  path(); ctx.setLineDash([34, 42]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.setLineDash([]);
  // start / finish chequer band
  const s0 = track.atDistance(0, -ROAD_HALF), s1 = track.atDistance(0, ROAD_HALF);
  const ang = track.start.angle;
  ctx.save(); ctx.translate(track.start.x, track.start.y); ctx.rotate(ang);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#14161f' : '#fff';
    ctx.fillRect(-18 + r * 13, -ROAD_HALF + c * (ROAD_HALF * 2 / 12), 13, ROAD_HALF * 2 / 12);
  }
  ctx.restore();
  text(ctx, '🏁 FINISH', s1.x, s1.y - 26, 30, '#fff', 'center', 900);
  for (const pad of track.boostPads) {
    if (Math.abs(pad.x - focus.x) > viewR) continue;
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = 'rgba(255,159,67,.9)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-24 + i * 20, -30); ctx.lineTo(-6 + i * 20, 0); ctx.lineTo(-24 + i * 20, 30);
      ctx.lineTo(-14 + i * 20, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const hz of track.hazards) {
    ctx.fillStyle = hz.kind === 'oil' ? 'rgba(20,16,34,.82)' : 'rgba(101,67,33,.8)';
    ctx.beginPath(); ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.66, hz.x % 3, 0, 7); ctx.fill();
    text(ctx, hz.kind === 'oil' ? '🛢️' : '🟤', hz.x, hz.y, 24, '#fff', 'center');
  }
  for (const coin of track.coins) {
    if (coin.taken || Math.abs(coin.x - focus.x) > viewR) continue;
    const bob = Math.sin(state.time * 4 + coin.phase) * 3;
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(coin.x, coin.y + bob, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '★', coin.x, coin.y + bob + 1, 14, '#8a5a00', 'center', 900);
  }
  for (const box of track.itemBoxes) {
    if (!box.active || Math.abs(box.x - focus.x) > viewR) continue;
    ctx.save(); ctx.translate(box.x, box.y + Math.sin(state.time * 3 + box.spin) * 4);
    ctx.rotate(Math.sin(state.time * 2 + box.spin) * 0.35);
    const g = ctx.createLinearGradient(-20, -20, 20, 20);
    g.addColorStop(0, '#7ee8fa'); g.addColorStop(0.5, '#ff7ab6'); g.addColorStop(1, '#ffe66d');
    ctx.fillStyle = g; roundRect(ctx, -21, -21, 42, 42, 9); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '?', 0, 2, 32, '#20243a', 'center', 900);
    ctx.restore();
  }
  for (const drop of race.drops) text(ctx, drop.icon, drop.x, drop.y, 34, '#fff', 'center');
  for (const proj of race.projectiles) {
    text(ctx, proj.icon, proj.x, proj.y, 36, '#fff', 'center');
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(proj.x, proj.y, 24, 0, 7); ctx.stroke();
  }
  if (race.ghost) {
    ctx.globalAlpha = 0.4; drawKart(ctx, race.ghost, state.time); ctx.globalAlpha = 1;
    text(ctx, 'GHOST', race.ghost.x, race.ghost.y - 34, 15, '#fff', 'center', 900);
  }
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) {
    if (kart.eliminated) continue;
    drawKart(ctx, kart, state.time);
    if (kart.isPlayer) {
      text(ctx, `▼ YOU · ${kart.racer.name}`, kart.x, kart.y - 48, 19, '#ffe66d', 'center', 900);
    } else if (Math.hypot(kart.x - focus.x, kart.y - focus.y) < 520) {
      text(ctx, kart.racer.name, kart.x, kart.y - 40, 15, '#fff', 'center', 800);
    }
  }
  for (const p of race.particles) {
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawHud(ctx, W, H, state);
  if (player.inkTimer > 0) {
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = 'rgba(16,14,40,.55)';
      ctx.beginPath(); ctx.arc((i * 211) % W, (i * 137) % H, 34 + (i % 4) * 16, 0, 7); ctx.fill();
    }
    text(ctx, '🦑 INKED!', W / 2, 120, 34, '#fff', 'center', 900);
  }
}
function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export { fmtTime };
function drawHud(ctx, W, H, state) {
  const race = state.race, player = race.karts[0];
  panel(ctx, 16, 14, 300, 104);
  text(ctx, `LAP ${Math.min(player.lap, race.laps)}/${race.laps}`, 32, 42, 34, '#ffe66d');
  text(ctx, `POSITION ${player.position}/${race.karts.filter((k) => !k.eliminated).length}`, 32, 82, 24, '#fff');
  panel(ctx, W / 2 - 220, 14, 440, 72);
  text(ctx, `${race.track.def.name} · ${race.mode.name}`, W / 2, 38, 22, '#fff', 'center');
  text(ctx, `⏱ ${fmtTime(race.time)}   best lap ${fmtTime(player.bestLap)}   🪙 ${player.coins}`, W / 2, 66, 19, '#aebaff', 'center', 700);
  panel(ctx, W - 196, 14, 180, 104);
  text(ctx, 'ITEM  [E]', W - 106, 36, 17, '#7ee8fa', 'center');
  if (player.item) {
    text(ctx, player.item.icon, W - 106, 72, 44, '#fff', 'center');
    text(ctx, `${player.item.name}${player.itemCharges > 1 ? ` ×${player.itemCharges}` : ''}`, W - 106, 102, 15, '#ffe66d', 'center', 800);
  } else if (player.roulette > 0) {
    text(ctx, ITEMS[Math.floor(state.time * 14) % ITEMS.length].icon, W - 106, 72, 44, '#fff', 'center');
    text(ctx, 'rolling…', W - 106, 102, 15, '#aebaff', 'center', 700);
  } else text(ctx, '— drive through ? —', W - 106, 76, 15, '#aebaff', 'center', 700);
  // standings
  panel(ctx, 16, 132, 218, 30 + race.standings.length * 25);
  text(ctx, 'STANDINGS', 30, 150, 16, '#7ee8fa');
  race.standings.forEach((kart, i) => {
    const y = 176 + i * 25;
    ctx.fillStyle = kart.racer.color; ctx.beginPath(); ctx.arc(38, y, 8, 0, 7); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}${kart.isPlayer ? ' (YOU)' : ''}${kart.finished ? ' 🏁' : ''}${kart.eliminated ? ' 💥' : ''}`,
      54, y, 16, kart.isPlayer ? '#ffe66d' : '#fff', 'left', kart.isPlayer ? 900 : 700);
  });
  // speed + drift
  panel(ctx, W - 246, H - 118, 230, 102);
  const kmh = Math.round(Math.hypot(player.vx, player.vy) * 0.62);
  text(ctx, `${kmh} km/h`, W - 131, H - 84, 34, player.boostTimer > 0 ? '#ff9f43' : '#fff', 'center', 900);
  roundRect(ctx, W - 226, H - 52, 190, 16, 8); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
  roundRect(ctx, W - 226, H - 52, 190 * Math.min(1, player.driftCharge), 16, 8);
  ctx.fillStyle = player.driftCharge > 0.85 ? '#ff5d8f' : '#7ee8fa'; ctx.fill();
  text(ctx, player.drifting ? 'DRIFT BOOST CHARGING…' : 'Shift = drift', W - 131, H - 24, 14, '#aebaff', 'center', 700);
  drawMinimap(ctx, W, H, state);
  if (race.message) text(ctx, race.message, W / 2, H * 0.3, race.messageSize || 64, '#ffe66d', 'center', 900);
  if (race.wrongWay) text(ctx, '⚠ WRONG WAY!', W / 2, H * 0.42, 40, '#ff4757', 'center', 900);
  if (race.countdown > 0) {
    text(ctx, race.countdown > 0.6 ? String(Math.ceil(race.countdown)) : 'GO!', W / 2, H * 0.38, 110, '#ffe66d', 'center', 900);
    text(ctx, `${race.karts.length} karts on the grid · ${race.laps} laps · cross the finish first!`, W / 2, H * 0.38 + 84, 24, '#fff', 'center', 800);
  }
}
function drawMinimap(ctx, W, H, state) {
  const race = state.race, track = race.track;
  const x = 16, y = H - 196, w = 218, h = 180;
  panel(ctx, x, y, w, h, 'rgba(16,20,38,.78)');
  const pts = track.points;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const s = Math.min((w - 24) / (maxX - minX), (h - 24) / (maxY - minY));
  const px = (p) => x + w / 2 + (p.x - (minX + maxX) / 2) * s;
  const py = (p) => y + h / 2 + (p.y - (minY + maxY) / 2) * s;
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(px(p), py(p)) : ctx.moveTo(px(p), py(p))));
  ctx.closePath(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.stroke();
  for (const kart of race.karts) {
    if (kart.eliminated) continue;
    ctx.fillStyle = kart.isPlayer ? '#ffe66d' : kart.racer.color;
    ctx.beginPath(); ctx.arc(px(kart), py(kart), kart.isPlayer ? 6 : 4, 0, 7); ctx.fill();
  }
  text(ctx, 'MAP', x + 14, y + 16, 13, '#7ee8fa');
}
export function drawResults(ctx, W, H, state) {
  state.buttons = [];
  drawRace(ctx, W, H, state);
  ctx.fillStyle = 'rgba(10,12,26,.62)'; ctx.fillRect(0, 0, W, H);
  const race = state.race, player = race.karts[0];
  panel(ctx, W / 2 - 360, 54, 720, 560, 'rgba(16,20,38,.94)');
  const title = player.position === 1 ? '🏆 YOU WIN!' : `🏁 FINISHED ${player.position}${['st', 'nd', 'rd'][player.position - 1] || 'th'}`;
  text(ctx, title, W / 2, 102, 48, '#ffe66d', 'center', 900);
  text(ctx, `${race.track.def.name} · ${race.mode.name} · time ${fmtTime(player.finishTime || race.time)} · best lap ${fmtTime(player.bestLap)} · 🪙 ${player.coins}`,
    W / 2, 142, 19, '#e8ecff', 'center', 700);
  // podium
  race.standings.slice(0, 3).forEach((kart, i) => {
    const x = W / 2 + [0, -190, 190][i], baseY = 330;
    const heights = [128, 92, 68];
    ctx.fillStyle = ['#ffd94d', '#cfd8ff', '#ff9f43'][i];
    roundRect(ctx, x - 72, baseY - heights[i], 144, heights[i], 10); ctx.fill();
    text(ctx, ['🥇', '🥈', '🥉'][i], x, baseY - heights[i] - 30, 38, '#fff', 'center');
    ctx.fillStyle = kart.racer.color; ctx.beginPath(); ctx.arc(x, baseY - heights[i] - 8, 0.1, 0, 7); ctx.fill();
    text(ctx, kart.racer.name, x, baseY - heights[i] + 26, 22, '#20243a', 'center', 900);
    text(ctx, kart.kartDef.name, x, baseY - heights[i] + 52, 15, '#4a4a5e', 'center', 700);
  });
  race.standings.forEach((kart, i) => {
    const col = i < 6 ? 0 : 1, row = i % 6;
    const x = W / 2 - 330 + col * 350, y = 356 + row * 30;
    ctx.fillStyle = kart.racer.color; ctx.beginPath(); ctx.arc(x + 12, y, 9, 0, 7); ctx.fill();
    const pts = race.mode.id === 'gp' || race.mode.id === 'daily' ? ` · ${race.points[kart.racer.id] || 0} pts` : '';
    text(ctx, `${i + 1}. ${kart.racer.name}${kart.isPlayer ? ' (YOU)' : ''}${pts}`, x + 30, y, 18,
      kart.isPlayer ? '#ffe66d' : '#fff', 'left', kart.isPlayer ? 900 : 700);
  });
  const nextLabel = race.nextTrack ? `▶ NEXT: ${race.nextTrack.name}` : '▶ RACE AGAIN';
  roundRect(ctx, W / 2 - 330, 548, 320, 48, 14); ctx.fillStyle = '#ff5d8f'; ctx.fill();
  text(ctx, nextLabel, W / 2 - 170, 573, 21, '#fff', 'center', 900);
  state.buttons.push({ x: W / 2 - 330, y: 548, w: 320, h: 48, action: 'next' });
  roundRect(ctx, W / 2 + 10, 548, 320, 48, 14); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
  text(ctx, '☰ MENU — 32 TRACKS', W / 2 + 170, 573, 21, '#fff', 'center', 900);
  state.buttons.push({ x: W / 2 + 10, y: 548, w: 320, h: 48, action: 'menu' });
}
