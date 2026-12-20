// Heads-up display and cockpit: altitude, speed and heading always
// lit, a compass tape, mission tracker, minimap, and — in cockpit
// view — a full instrument panel with glowing gauges.
import { KEYS_HELP, PALETTE, VIEW } from './config.js';
import { altitudeFeet, headingDegrees, objective, speedKnots } from './flight.js';
import { ISLANDS, RINGS, RUNWAY } from './world.js';

const W = VIEW.width;
const H = VIEW.height;

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,196,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function readout(ctx, x, y, label, value, unit, warn = false) {
  panel(ctx, x, y, 168, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(label, x + 16, y + 26);
  ctx.fillStyle = warn ? PALETTE.red : PALETTE.hud;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(value, x + 16, y + 62);
  const width = ctx.measureText(value).width;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(unit, x + 22 + width, y + 62);
}

export function drawHud(ctx, flight, view, time) {
  const goal = objective(flight);
  readout(ctx, 22, 20, 'ALTITUDE', String(altitudeFeet(flight)), 'FT',
    flight.y < 45 && flight.state === 'flying');
  readout(ctx, 204, 20, 'AIRSPEED', String(speedKnots(flight)), 'KT',
    flight.speed < 26 && flight.state === 'flying');
  readout(ctx, 386, 20, 'HEADING', String(headingDegrees(flight)).padStart(3, '0'), '°');

  drawCompass(ctx, flight);
  drawMission(ctx, flight, goal);
  if (view !== 'cockpit') drawMinimap(ctx, flight);
  drawObjectiveArrow(ctx, goal, time);

  if (view === 'cockpit') drawCockpit(ctx, flight, time);
  else drawThrottle(ctx, flight);

  if (flight.state === 'flying' && flight.speed < 26) {
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(time * 9) > 0 ? PALETTE.red : PALETTE.amber;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('⚠ STALL — NOSE DOWN, THROTTLE UP', W / 2, 168);
  }
  if (flight.message && time - flight.messageAt < 6) {
    ctx.textAlign = 'center';
    ctx.font = '700 23px system-ui, sans-serif';
    const width = ctx.measureText(flight.message).width + 44;
    panel(ctx, W / 2 - width / 2, H - (view === 'cockpit' ? 238 : 86), width, 46, 23);
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(flight.message, W / 2, H - (view === 'cockpit' ? 207 : 55));
  }
}

function drawCompass(ctx, flight) {
  const cx = 714;
  panel(ctx, cx - 158, 20, 316, 58);
  const heading = headingDegrees(flight);
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.textAlign = 'center';
  for (let deg = -60; deg <= 60; deg += 15) {
    const value = ((heading + deg) % 360 + 360) % 360;
    const x = cx + deg * 2.35;
    ctx.fillStyle = names[value] ? PALETTE.amber : PALETTE.hudDim;
    ctx.font = names[value] ? '800 21px system-ui, sans-serif' : '600 14px system-ui, sans-serif';
    ctx.fillText(names[value] ?? String(Math.round(value / 10)), x, 56);
    ctx.fillRect(x - 1, 64, 2, 8);
  }
  ctx.beginPath();
  ctx.moveTo(cx - 9, 24); ctx.lineTo(cx + 9, 24); ctx.lineTo(cx, 38);
  ctx.closePath();
  ctx.fillStyle = PALETTE.ring;
  ctx.fill();
}

function drawMission(ctx, flight, goal) {
  panel(ctx, W - 330, 20, 308, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('✉ SUNRISE MAIL RUN', W - 308, 48);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 21px system-ui, sans-serif';
  const label = goal.isRing
    ? `Ring ${flight.ring + 1} of ${RINGS.length} · ${Math.round(goal.distance)} m`
    : `Land on the strip · ${Math.round(goal.distance)} m`;
  ctx.fillText(label, W - 308, 78);
  RINGS.forEach((_, i) => {
    ctx.beginPath();
    ctx.arc(W - 296 + i * 34, 108, 11, 0, Math.PI * 2);
    ctx.strokeStyle = i < flight.ring ? PALETTE.green : i === flight.ring ? PALETTE.ring : 'rgba(255,233,196,0.4)';
    ctx.lineWidth = i === flight.ring ? 5 : 3;
    ctx.stroke();
    if (i < flight.ring) {
      ctx.fillStyle = PALETTE.green;
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', W - 296 + i * 34, 113);
      ctx.textAlign = 'left';
    }
  });
  panel(ctx, W - 330, 150, 308, 62);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('SCORE', W - 308, 176);
  ctx.fillText('TIME', W - 196, 176);
  ctx.fillText('FUEL', W - 108, 176);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(String(flight.score), W - 308, 203);
  const mins = Math.floor(flight.time / 60);
  const secs = String(Math.floor(flight.time % 60)).padStart(2, '0');
  ctx.fillText(`${mins}:${secs}`, W - 196, 203);
  ctx.fillStyle = flight.fuel < 60 ? PALETTE.red : PALETTE.green;
  ctx.fillRect(W - 108, 188, 72 * Math.min(1, flight.fuel / 420), 12);
  ctx.strokeStyle = 'rgba(255,233,196,0.4)';
  ctx.strokeRect(W - 108, 188, 72, 12);
}

function drawMinimap(ctx, flight) {
  const x = W - 196;
  const y = H - 252;
  const w = 174;
  const h = 228;
  panel(ctx, x, y, w, h);
  const mapX = (wx) => x + w / 2 + wx * 0.052;
  const mapY = (wz) => y + h - 18 - (wz + 1100) * 0.047;
  ctx.fillStyle = 'rgba(63,125,74,0.85)';
  for (const isle of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(mapX(isle.x), mapY(isle.z), isle.r * 0.052, isle.r * 0.047, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f6e7c8';
  ctx.fillRect(mapX(RUNWAY.x) - 2, mapY(RUNWAY.z1), 4, (RUNWAY.z1 - RUNWAY.z0) * 0.047);
  RINGS.forEach((ring, i) => {
    ctx.beginPath();
    ctx.arc(mapX(ring.x), mapY(ring.z), i === flight.ring ? 6 : 4, 0, Math.PI * 2);
    ctx.strokeStyle = i < flight.ring ? PALETTE.green : PALETTE.ring;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });
  ctx.save();
  ctx.translate(mapX(flight.x), mapY(flight.z));
  ctx.rotate(flight.heading);
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fillStyle = '#ff6b5e';
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ARCHIPELAGO', x + 12, y + 20);
}

function drawObjectiveArrow(ctx, goal, time) {
  if (Math.abs(goal.bearing) < 0.12) return;
  const x = W / 2 + Math.sign(goal.bearing) * 250;
  const y = 150 + Math.sin(time * 4) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sign(goal.bearing) * Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(15, 12); ctx.lineTo(0, 4); ctx.lineTo(-15, 12);
  ctx.closePath();
  ctx.fillStyle = PALETTE.ring;
  ctx.shadowColor = 'rgba(255,190,60,0.9)';
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.restore();
}

function drawThrottle(ctx, flight) {
  panel(ctx, 22, H - 164, 64, 142);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THR', 54, H - 142);
  ctx.fillStyle = 'rgba(255,233,196,0.18)';
  ctx.fillRect(42, H - 132, 24, 82);
  const fill = 82 * flight.throttle;
  const grad = ctx.createLinearGradient(0, H - 132, 0, H - 50);
  grad.addColorStop(0, PALETTE.red);
  grad.addColorStop(0.55, PALETTE.amber);
  grad.addColorStop(1, PALETTE.green);
  ctx.fillStyle = grad;
  ctx.fillRect(42, H - 50 - fill, 24, fill);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(flight.throttle * 100)}%`, 54, H - 30);
}

// Cockpit: coaming, yoke, and six lit gauges over the dawn.
function drawCockpit(ctx, flight, time) {
  const dashY = H - 196;
  const dash = ctx.createLinearGradient(0, dashY, 0, H);
  dash.addColorStop(0, '#2a3350');
  dash.addColorStop(0.18, '#1a2138');
  dash.addColorStop(1, '#0d1326');
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, dashY + 66);
  ctx.quadraticCurveTo(W / 2, dashY - 58, W, dashY + 66);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 66);
  ctx.quadraticCurveTo(W / 2, dashY - 58, W, dashY + 66);
  ctx.stroke();
  // Windscreen pillars.
  ctx.fillStyle = '#141b30';
  for (const side of [0, 1]) {
    ctx.beginPath();
    const x = side ? W : 0;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (side ? -16 : 16), 0);
    ctx.lineTo(x + (side ? -82 : 82), dashY + 60);
    ctx.lineTo(x, dashY + 90);
    ctx.closePath();
    ctx.fill();
  }
  gauge(ctx, 300, H - 104, 62, 'ALT FT', altitudeFeet(flight) / 4000, String(altitudeFeet(flight)));
  gauge(ctx, 452, H - 104, 62, 'KNOTS', speedKnots(flight) / 160, String(speedKnots(flight)));
  drawAttitude(ctx, W / 2, H - 104, 70, flight);
  gauge(ctx, W - 452, H - 104, 62, 'HEADING', headingDegrees(flight) / 360,
    String(headingDegrees(flight)).padStart(3, '0'));
  gauge(ctx, W - 300, H - 104, 62, 'THROTTLE', flight.throttle, `${Math.round(flight.throttle * 100)}%`);
  // Yoke that mirrors the bank.
  ctx.save();
  ctx.translate(W / 2, H - 26);
  ctx.rotate(flight.roll * 0.7);
  ctx.strokeStyle = '#39415e';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(0, 34, 58, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hull;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = Math.sin(time * 2.4) > -0.4 ? PALETTE.green : '#1d4e2e';
  ctx.beginPath();
  ctx.arc(W / 2 - 150, H - 168, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAIL SECURED', W / 2 - 136, H - 163);
}

function gauge(ctx, cx, cy, r, label, fraction, value) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0f20';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = PALETTE.hudDim;
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.min(1, Math.max(0, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * (r - 13), cy + Math.sin(needle) * (r - 13));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(value, cx, cy + r * 0.52);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(label, cx, cy + r * 0.78);
}

function drawAttitude(ctx, cx, cy, r, flight) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-flight.roll);
  const pitchPx = flight.pitch * r * 1.15;
  ctx.fillStyle = '#3d6ea8';
  ctx.fillRect(-r * 1.5, -r * 1.5 + pitchPx, r * 3, r * 1.5);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-r * 1.5, pitchPx, r * 3, r * 1.5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 1.5, pitchPx);
  ctx.lineTo(r * 1.5, pitchPx);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,179,71,0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy);
  ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 34, cy);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
}

export function drawOverlay(ctx, mode, flight) {
  ctx.fillStyle = 'rgba(10,14,30,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 118, 660, mode === 'start' ? 486 : 330, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '900 46px system-ui, sans-serif';
  const title = mode === 'start' ? 'DAWN ARCHIPELAGO'
    : mode === 'pause' ? 'PAUSED'
      : flight.state === 'landed' ? 'MAIL DELIVERED ✉' : 'RUN OVER';
  ctx.fillText(title, W / 2, 188);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(mode === 'start' ? 'C O U R I E R' : flight.message, W / 2, 228);
  if (mode === 'start') {
    ctx.font = '500 19px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('Thread 8 golden rings between the volcanic islands,', W / 2, 272);
    ctx.fillText('then land on the home strip before the fuel runs dry.', W / 2, 300);
    ctx.textAlign = 'left';
    KEYS_HELP.forEach(([key, action], i) => {
      const y = 344 + i * 30;
      ctx.fillStyle = PALETTE.ring;
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText(key, W / 2 - 250, y);
      ctx.fillStyle = PALETTE.hud;
      ctx.font = '500 17px system-ui, sans-serif';
      ctx.fillText(action, W / 2 - 30, y);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.green;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to take off', W / 2, 586);
  } else {
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(`Score ${flight.score} · Rings ${flight.ring}/${RINGS.length}`, W / 2, 292);
    ctx.fillStyle = PALETTE.green;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(mode === 'pause' ? 'P to resume · R to restart' : 'Press R to fly the run again', W / 2, 352);
  }
}
