// Dawn Archipelago Courier — shared tuning and palette.
// One sunrise mail run: thread eight golden rings between volcanic
// islands, then put the little red courier down on the island strip.

export const VIEW = { width: 1280, height: 720, fov: 1.05 };

export const PLANE = {
  start: { x: 0, y: 185, z: -980 },
  heading: 0,          // radians, 0 = north (+z), clockwise from above
  cruiseSpeed: 58,     // metres per second at full throttle
  stallSpeed: 24,
  maxPitch: 0.52,
  maxRoll: 1.05,
  turnRate: 0.62,      // heading radians per second at full bank
  climbRate: 26,
  fuelSeconds: 420,
};

export const COURSE = {
  ringRadius: 34,
  ringScore: 1000,
  centreBonus: 500,
  landingScore: 2500,
  parSeconds: 150,
};

// Dawn palette: deep indigo zenith, apricot horizon, teal sea.
export const PALETTE = {
  zenith: '#1d2a5e',
  midSky: '#5a4a8f',
  horizon: '#ff9e5e',
  sunCore: '#fff3c4',
  sunGlow: 'rgba(255,166,88,0.55)',
  seaFar: '#1d4e6e',
  seaNear: '#0f3550',
  foam: 'rgba(255,240,214,0.5)',
  sand: '#e8c98f',
  grassLow: '#3f7d4a',
  grassHigh: '#6fae56',
  rock: '#6b5a6e',
  volcano: '#4c3f58',
  lava: '#ff7a3c',
  cloud: 'rgba(255,214,190,0.85)',
  cloudShade: 'rgba(122,92,150,0.34)',
  ring: '#ffd34d',
  ringDim: 'rgba(255,211,77,0.35)',
  hull: '#c93b32',
  hullDark: '#8e2620',
  cream: '#f6e7c8',
  glass: '#9fd8e8',
  ink: '#10182e',
  hud: '#ffe9c4',
  hudDim: 'rgba(255,233,196,0.72)',
  panel: 'rgba(16,24,46,0.82)',
  amber: '#ffb347',
  green: '#7ee787',
  red: '#ff6b5e',
};

export const KEYS_HELP = [
  ['W / S or ↑ / ↓', 'pitch down / up'],
  ['A / D or ← / →', 'bank left / right'],
  ['Shift / Ctrl', 'throttle up / down'],
  ['Mouse drag', 'look around the cockpit'],
  ['C', 'chase view / cockpit view'],
  ['P', 'pause'],
  ['R', 'restart the mail run'],
  ['M', 'engine sound on / off'],
];
