// Flight model and mission logic: bank to turn, pitch to climb,
// throttle for speed, eight rings in order, then a gentle touchdown.
import { COURSE, PLANE } from './config.js';
import { RINGS, RUNWAY, groundHeight, onRunway } from './world.js';

export function newFlight() {
  return {
    x: PLANE.start.x, y: PLANE.start.y, z: PLANE.start.z,
    heading: PLANE.heading, pitch: 0, roll: 0,
    speed: 42, throttle: 0.72, vertical: 0,
    ring: 0, score: 0, time: 0, fuel: PLANE.fuelSeconds,
    state: 'flying', // flying | landed | ditched | crashed
    message: 'Thread ring 1 — follow the golden beacon',
    messageAt: 0, lastRingQuality: '', wind: 0, shake: 0,
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const approach = (v, target, rate, dt) =>
  v + clamp(target - v, -rate * dt, rate * dt);

// controls: {pitch:-1..1, roll:-1..1, throttle:-1..1} from keys/mouse.
export function stepFlight(f, controls, dt) {
  if (f.state !== 'flying') return f;
  f.time += dt;
  f.fuel = Math.max(0, f.fuel - dt * (0.35 + f.throttle));
  f.wind = Math.sin(f.time * 0.23) * 2.4 + Math.sin(f.time * 0.071) * 1.6;

  f.throttle = clamp(f.throttle + controls.throttle * dt * 0.55, 0, 1);
  const targetRoll = controls.roll * PLANE.maxRoll;
  f.roll = approach(f.roll, targetRoll, 2.6, dt);
  const targetPitch = controls.pitch * PLANE.maxPitch;
  f.pitch = approach(f.pitch, targetPitch, 1.7, dt);

  // Banked turn, gentler at speed; pitch trades speed for height.
  f.heading += Math.sin(f.roll) * PLANE.turnRate * dt * clamp(46 / f.speed, 0.55, 1.25);
  const thrust = f.fuel > 0 ? f.throttle * PLANE.cruiseSpeed : 0;
  f.speed = approach(f.speed, thrust - Math.sin(f.pitch) * 22, 9, dt);
  f.speed = clamp(f.speed, 0, 78);

  const stalled = f.speed < PLANE.stallSpeed;
  const lift = Math.sin(f.pitch) * PLANE.climbRate * clamp(f.speed / 44, 0, 1.2);
  f.vertical = approach(f.vertical, stalled ? -13 : lift - 1.2, 16, dt);
  f.shake = stalled ? Math.min(1, f.shake + dt * 2) : Math.max(0, f.shake - dt * 2);

  f.x += Math.sin(f.heading) * f.speed * dt + f.wind * dt;
  f.z += Math.cos(f.heading) * f.speed * dt;
  f.y += f.vertical * dt;
  f.y = Math.min(f.y, 720);

  checkRing(f);
  checkGround(f, stalled);
  return f;
}

function checkRing(f) {
  const ring = RINGS[f.ring];
  if (!ring) return;
  const dx = f.x - ring.x;
  const dy = f.y - ring.y;
  const dz = f.z - ring.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist > COURSE.ringRadius) return;
  const deadCentre = dist < COURSE.ringRadius * 0.42;
  f.score += COURSE.ringScore + (deadCentre ? COURSE.centreBonus : 0);
  f.lastRingQuality = deadCentre ? 'DEAD CENTRE +500' : 'THREADED +1000';
  f.ring += 1;
  f.messageAt = f.time;
  f.message = f.ring < RINGS.length
    ? `${f.lastRingQuality} — ring ${f.ring + 1} ahead`
    : `${f.lastRingQuality} — mail complete, land on the island strip`;
}

function checkGround(f, stalled) {
  const ground = Math.max(groundHeight(f.x, f.z), 0);
  const strip = onRunway(f.x, f.z) ? RUNWAY.y : ground;
  if (f.y > strip + 2.5) return;
  const gentle = f.vertical > -7 && Math.abs(f.roll) < 0.35 && !stalled;
  if (onRunway(f.x, f.z) && gentle && f.speed < 52) {
    f.y = RUNWAY.y + 2.5;
    f.state = 'landed';
    const timeBonus = Math.max(0, Math.round((COURSE.parSeconds - f.time) * 12));
    f.score += (f.ring === RINGS.length ? COURSE.landingScore : 600) + timeBonus;
    f.message = f.ring === RINGS.length
      ? 'Touchdown! The sunrise mail is delivered.'
      : 'Down safely, but rings were left unflown.';
  } else if (ground <= 0.5 && gentle) {
    f.y = 2.5;
    f.state = 'ditched';
    f.message = 'A gentle ditching — the mail got wet.';
  } else {
    f.state = 'crashed';
    f.message = stalled ? 'Stalled into the terrain.' : 'That arrival was too firm.';
  }
  f.messageAt = f.time;
}

// Bearing and distance to the current objective, for HUD and beacon.
export function objective(f) {
  const ring = RINGS[f.ring];
  const target = ring ?? { x: RUNWAY.x, y: RUNWAY.y + 30, z: (RUNWAY.z0 + RUNWAY.z1) / 2 };
  const dx = target.x - f.x;
  const dz = target.z - f.z;
  let bearing = Math.atan2(dx, dz) - f.heading;
  while (bearing > Math.PI) bearing -= Math.PI * 2;
  while (bearing < -Math.PI) bearing += Math.PI * 2;
  return { target, bearing, distance: Math.hypot(dx, target.y - f.y, dz), isRing: Boolean(ring) };
}

export const headingDegrees = (f) =>
  Math.round(((f.heading * 180) / Math.PI) % 360 + 360) % 360;
export const altitudeFeet = (f) => Math.max(0, Math.round(f.y * 3.28));
export const speedKnots = (f) => Math.round(f.speed * 1.94);
