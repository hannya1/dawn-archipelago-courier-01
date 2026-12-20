// Dawn Archipelago Courier — game loop and screens.
// Fly the sunrise mail run: eight golden rings between volcanic
// islands, then a gentle touchdown on the home strip.
import { VIEW } from './config.js';
import { newFlight, stepFlight } from './flight.js';
import { drawHud, drawOverlay } from './hud.js';
import { easeLook, makeInput } from './input.js';
import { drawScene } from './render.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('sky');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const audio = makeAudio();

let flight = newFlight();
let view = 'chase';
let mode = 'start'; // start | flying | pause | end
let lastRing = 0;
let clock = 0;

const SHOTS = {
  1: { x: 0, y: 198, z: -640, heading: 0.1, pitch: 0.06, roll: -0.2, ring: 0, score: 0, view: 'chase', message: 'Thread ring 1 — follow the golden beacon' },
  2: { x: -90, y: 248, z: -210, heading: -0.52, pitch: 0.1, roll: -0.64, ring: 1, score: 1500, view: 'chase', message: 'DEAD CENTRE +500 — ring 2 by the lighthouse' },
  3: { x: 8, y: 102, z: 2140, heading: 0.03, pitch: -0.15, roll: 0.09, ring: 8, score: 9800, view: 'chase', message: 'Mail complete — final approach, gear down' },
  4: { x: -185, y: 328, z: 620, heading: 0.04, pitch: 0.05, roll: 0.26, ring: 3, score: 4300, view: 'cockpit', message: 'Ring 4 on the volcano shoulder' },
};
const shotParam = new URLSearchParams(location.search).get('shot');
const shot = SHOTS[shotParam];
if (shot) {
  Object.assign(flight, shot, { speed: 52, throttle: 0.78, time: 64, messageAt: 64 });
  view = shot.view;
  mode = 'flying';
  clock = 64;
}

const input = makeInput(canvas, {
  toggleView() { view = view === 'chase' ? 'cockpit' : 'chase'; },
  togglePause() {
    if (mode === 'flying') mode = 'pause';
    else if (mode === 'pause') mode = 'flying';
  },
  restart() {
    flight = newFlight();
    lastRing = 0;
    mode = 'flying';
    audio.start();
  },
  toggleSound() { audio.toggle(); },
  confirm() {
    audio.start();
    if (mode === 'start') mode = 'flying';
    else if (mode === 'end') { flight = newFlight(); lastRing = 0; mode = 'flying'; }
  },
});

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000 || 0.016);
  frame.last = now;
  if (mode !== 'pause') clock += dt;
  easeLook(input, dt);

  if (mode === 'flying' && !shot) {
    stepFlight(flight, input.controls(), dt);
    if (flight.ring > lastRing) {
      audio.chime(flight.lastRingQuality.includes('CENTRE'));
      lastRing = flight.ring;
    }
    if (flight.state !== 'flying') mode = 'end';
  } else if (mode === 'start') {
    // Gentle autopilot behind the title: straight over the dawn sea.
    stepFlight(flight, { pitch: 0.04, roll: Math.sin(clock * 0.3) * 0.16, throttle: 0 }, dt);
    if (flight.z > 300) flight = newFlight();
  }
  audio.update(flight);

  drawScene(ctx, flight, input, view, clock);
  drawHud(ctx, flight, view, clock);
  if (mode === 'start') drawOverlay(ctx, 'start', flight);
  else if (mode === 'pause') drawOverlay(ctx, 'pause', flight);
  else if (mode === 'end') drawOverlay(ctx, 'end', flight);
}
requestAnimationFrame(frame);
