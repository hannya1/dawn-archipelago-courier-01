// The archipelago: seeded islands, the ring course, the home strip,
// lighthouse, village, boats and birds. Everything is placed by a
// deterministic generator so every pilot flies the same sunrise.

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry(20261220);
const jitter = (amount) => (rand() * 2 - 1) * amount;

// Islands: x/z centre, radius, peak height, kind drives the dressing.
export const ISLANDS = [
  { x: -520, z: -620, r: 300, h: 120, kind: 'green' },
  { x: 560, z: -480, r: 260, h: 96, kind: 'green' },
  { x: -430, z: -60, r: 230, h: 84, kind: 'lighthouse' },
  { x: 640, z: 240, r: 340, h: 150, kind: 'green' },
  { x: -680, z: 560, r: 300, h: 110, kind: 'village' },
  { x: 120, z: 980, r: 430, h: 330, kind: 'volcano' },
  { x: -760, z: 1180, r: 280, h: 104, kind: 'green' },
  { x: 780, z: 1420, r: 320, h: 138, kind: 'village' },
  { x: -560, z: 1780, r: 260, h: 92, kind: 'green' },
  { x: 620, z: 2050, r: 290, h: 118, kind: 'lighthouse' },
  { x: 0, z: 2720, r: 380, h: 46, kind: 'home' },
  { x: -900, z: 2620, r: 300, h: 130, kind: 'green' },
  { x: 920, z: 2860, r: 340, h: 150, kind: 'green' },
  { x: -240, z: 3300, r: 420, h: 190, kind: 'volcano' },
];

// The eight mail rings, in order, weaving between the islands.
export const RINGS = [
  { x: 0, y: 195, z: -460 },
  { x: -250, y: 235, z: 30 },
  { x: 210, y: 265, z: 470 },
  { x: -190, y: 330, z: 900 },
  { x: 330, y: 250, z: 1330 },
  { x: 40, y: 205, z: 1720 },
  { x: -300, y: 175, z: 2050 },
  { x: 0, y: 150, z: 2320 },
];

// Home strip on the last island: threshold, far end, width, elevation.
export const RUNWAY = { x: 0, z0: 2480, z1: 2920, halfWidth: 26, y: 14 };

export const LIGHTHOUSES = ISLANDS
  .filter((isle) => isle.kind === 'lighthouse')
  .map((isle) => ({ x: isle.x, z: isle.z, base: isle.h * 0.72, height: 74 }));

// Palm and pine silhouettes scattered on the green slopes.
export const TREES = [];
for (const isle of ISLANDS) {
  const count = isle.kind === 'home' ? 26 : 42;
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const dist = isle.r * (0.25 + rand() * 0.62);
    const x = isle.x + Math.cos(angle) * dist;
    const z = isle.z + Math.sin(angle) * dist;
    if (isle.kind === 'home' && Math.abs(x - RUNWAY.x) < 70) continue;
    TREES.push({ x, z, y: groundHeight(x, z), s: 9 + rand() * 9, palm: rand() < 0.55 });
  }
}

// Village houses with lit dawn windows.
export const HOUSES = [];
for (const isle of ISLANDS.filter((i) => i.kind === 'village' || i.kind === 'home')) {
  for (let i = 0; i < 16; i += 1) {
    const angle = rand() * Math.PI * 2;
    const dist = isle.r * (0.35 + rand() * 0.45);
    const x = isle.x + Math.cos(angle) * dist;
    const z = isle.z + Math.sin(angle) * dist;
    if (isle.kind === 'home' && Math.abs(x - RUNWAY.x) < 90) continue;
    HOUSES.push({ x, z, y: groundHeight(x, z), w: 16 + rand() * 14, h: 10 + rand() * 8, lit: rand() < 0.8 });
  }
}

// Fishing boats with white wakes, drifting slowly east.
export const BOATS = Array.from({ length: 9 }, (_, i) => ({
  x: jitter(850), z: -700 + i * 460 + jitter(140), drift: 1.5 + rand() * 2,
}));

// Dawn cloud banks the course threads between.
export const CLOUDS = Array.from({ length: 26 }, () => ({
  x: jitter(1500), y: 300 + rand() * 260, z: -900 + rand() * 4600,
  s: 130 + rand() * 220, drift: 2 + rand() * 3,
}));

// A skein of gulls circling the lighthouse island.
export const GULLS = Array.from({ length: 14 }, (_, i) => ({
  phase: (i / 14) * Math.PI * 2, radius: 90 + (i % 4) * 36, height: 190 + (i % 5) * 18,
}));

// Smooth island heightfield: a raised cosine dome per island, sea at 0.
export function groundHeight(x, z) {
  let height = 0;
  for (const isle of ISLANDS) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const dist = Math.hypot(dx, dz);
    if (dist >= isle.r) continue;
    const dome = 0.5 + 0.5 * Math.cos((dist / isle.r) * Math.PI);
    height = Math.max(height, isle.h * Math.pow(dome, 1.35));
  }
  if (Math.abs(x - RUNWAY.x) < 120 && z > RUNWAY.z0 - 160 && z < RUNWAY.z1 + 160) {
    height = Math.min(height, RUNWAY.y + Math.abs(x - RUNWAY.x) * 0.06);
  }
  return height;
}

export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.halfWidth && z >= RUNWAY.z0 && z <= RUNWAY.z1;
}
