// Closed-spline track geometry: every one of the 32 tracks is generated from
// its seed into a smooth centreline with item boxes, coins, boost pads,
// hazards, decorations and a chequered start/finish line.
import { mulberry32 } from './data.js';

export const ROAD_HALF = 92;

export function buildTrack(trackDef) {
  const rng = mulberry32(trackDef.seed);
  const corners = trackDef.corners;
  const control = [];
  for (let i = 0; i < corners; i++) {
    const angle = (i / corners) * Math.PI * 2;
    const radius = 780 + rng() * 620 + (i % 2 ? 160 : -60);
    control.push({
      x: Math.cos(angle) * radius * (1.15 + rng() * 0.25),
      y: Math.sin(angle) * radius * (0.78 + rng() * 0.22),
    });
  }
  const points = [];
  const perSegment = 36;
  for (let i = 0; i < corners; i++) {
    const p0 = control[(i + corners - 1) % corners];
    const p1 = control[i];
    const p2 = control[(i + 1) % corners];
    const p3 = control[(i + 2) % corners];
    for (let j = 0; j < perSegment; j++) {
      const t = j / perSegment, t2 = t * t, t3 = t2 * t;
      points.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  const n = points.length;
  const lengths = [0];
  for (let i = 1; i <= n; i++) {
    const a = points[i - 1], b = points[i % n];
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalLength = lengths[n];
  const tangentAt = (idx) => {
    const a = points[(idx - 2 + n) % n], b = points[(idx + 2) % n];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  };
  const atDistance = (dist, lateral = 0) => {
    let d = ((dist % totalLength) + totalLength) % totalLength;
    let lo = 0, hi = n;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (lengths[mid + 1] < d) lo = mid + 1; else hi = mid; }
    const i = lo % n, segLen = (lengths[i + 1] - lengths[i]) || 1;
    const t = (d - lengths[i]) / segLen;
    const a = points[i], b = points[(i + 1) % n];
    const tan = tangentAt(i);
    return {
      x: a.x + (b.x - a.x) * t - tan.y * lateral,
      y: a.y + (b.y - a.y) * t + tan.x * lateral,
      angle: Math.atan2(tan.y, tan.x), index: i,
    };
  };
  const itemBoxes = [];
  for (let row = 0; row < 8; row++) {
    const dist = totalLength * (0.08 + row * 0.115);
    for (const lateral of [-52, 0, 52]) {
      const p = atDistance(dist, lateral);
      itemBoxes.push({ x: p.x, y: p.y, dist, lateral, active: true, timer: 0, spin: rng() * 6 });
    }
  }
  const coins = [];
  for (let i = 0; i < 60; i++) {
    const dist = totalLength * ((i + 0.5) / 60);
    const lateral = Math.sin(i * 1.7 + trackDef.seed) * 58;
    const p = atDistance(dist, lateral);
    coins.push({ x: p.x, y: p.y, taken: false, timer: 0, phase: rng() * 6 });
  }
  const boostPads = [];
  for (let i = 0; i < 10; i++) {
    const dist = totalLength * (0.05 + i * 0.098 + rng() * 0.02);
    const lateral = (rng() - 0.5) * 90;
    const p = atDistance(dist, lateral);
    boostPads.push({ x: p.x, y: p.y, angle: p.angle });
  }
  const hazards = [];
  for (let i = 0; i < 8; i++) {
    const dist = totalLength * (0.12 + i * 0.11 + rng() * 0.03);
    const lateral = (rng() - 0.5) * 110;
    const p = atDistance(dist, lateral);
    hazards.push({ x: p.x, y: p.y, r: 30 + rng() * 22, kind: i % 2 ? 'oil' : 'mud' });
  }
  const decorations = [];
  for (let i = 0; i < 220; i++) {
    const dist = rng() * totalLength;
    const side = rng() > 0.5 ? 1 : -1;
    const lateral = side * (ROAD_HALF + 55 + rng() * 420);
    const p = atDistance(dist, lateral);
    decorations.push({ x: p.x, y: p.y, scale: 0.7 + rng() * 1.1, variant: Math.floor(rng() * 4) });
  }
  return {
    def: trackDef, points, lengths, totalLength, atDistance, tangentAt,
    itemBoxes, coins, boostPads, hazards, decorations,
    start: atDistance(0, 0),
  };
}

// Nearest centreline progress for a kart; searches around its last index so
// progress (and therefore laps and positions) never jumps across the track.
export function locateOnTrack(track, kart) {
  const pts = track.points, n = pts.length;
  let best = kart.trackIndex || 0, bestD = Infinity;
  for (let k = -26; k <= 42; k++) {
    const i = (((kart.trackIndex || 0) + k) % n + n) % n;
    const dx = kart.x - pts[i].x, dy = kart.y - pts[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const tan = track.tangentAt(best);
  const relX = kart.x - pts[best].x, relY = kart.y - pts[best].y;
  kart.trackIndex = best;
  kart.lateral = -relX * tan.y + relY * tan.x;
  kart.along = track.lengths[best] + relX * tan.x + relY * tan.y;
  kart.offRoad = Math.abs(kart.lateral) > ROAD_HALF;
  return kart;
}
export function gridSlot(track, slot) {
  const row = Math.floor(slot / 2), col = slot % 2;
  const dist = -46 - row * 74;
  const lateral = col === 0 ? -44 : 44;
  const p = track.atDistance(dist, lateral);
  return { x: p.x, y: p.y, angle: p.angle, dist, lateral };
}
