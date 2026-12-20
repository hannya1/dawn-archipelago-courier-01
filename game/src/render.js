// Software-3D sunrise renderer: projected island meshes over a teal
// sea, a smoking volcano, striped lighthouses with sweeping beams,
// golden mail rings, and the little red courier in chase view.
// No images, no network — every pixel is drawn from the world data.
import { PALETTE, VIEW } from './config.js';
import {
  BOATS, CLOUDS, GULLS, HOUSES, ISLANDS, LIGHTHOUSES, RINGS, RUNWAY, TREES,
  groundHeight,
} from './world.js';
import { objective } from './flight.js';

const SUN = { azimuth: 0.42, elevation: 0.13 }; // north-east, just risen

export function makeCamera(flight, input, view, time) {
  const back = view === 'cockpit' ? 0 : 46;
  const up = view === 'cockpit' ? 3.2 : 13;
  const shake = flight.shake * 0.6;
  return {
    x: flight.x - Math.sin(flight.heading) * back + Math.sin(time * 47) * shake,
    y: flight.y + up + Math.cos(time * 53) * shake,
    z: flight.z - Math.cos(flight.heading) * back,
    heading: flight.heading + input.lookYaw,
    pitch: flight.pitch * 0.55 - 0.045 - input.lookPitch,
    roll: flight.roll * 0.62,
    focal: (VIEW.width / 2) / Math.tan(VIEW.fov / 2),
  };
}

// World point -> screen point, or null when behind the camera.
export function project(cam, x, y, z) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const dz = z - cam.z;
  const sinH = Math.sin(cam.heading);
  const cosH = Math.cos(cam.heading);
  const camX = dx * cosH - dz * sinH;
  const flatZ = dx * sinH + dz * cosH;
  const sinP = Math.sin(cam.pitch);
  const cosP = Math.cos(cam.pitch);
  const camY = dy * cosP - flatZ * sinP;
  const camZ = dy * sinP + flatZ * cosP;
  if (camZ < 4) return null;
  let sx = VIEW.width / 2 + (camX / camZ) * cam.focal;
  let sy = VIEW.height / 2 - (camY / camZ) * cam.focal;
  const rx = sx - VIEW.width / 2;
  const ry = sy - VIEW.height / 2;
  const cosR = Math.cos(-cam.roll);
  const sinR = Math.sin(-cam.roll);
  sx = VIEW.width / 2 + rx * cosR - ry * sinR;
  sy = VIEW.height / 2 + rx * sinR + ry * cosR;
  return { x: sx, y: sy, z: camZ, scale: cam.focal / camZ };
}

function poly(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

export function drawScene(ctx, flight, input, view, time) {
  const cam = makeCamera(flight, input, view, time);
  drawSky(ctx, cam, time);
  drawSea(ctx, cam, flight, time);
  drawIslands(ctx, cam, time);
  drawRunway(ctx, cam, time);
  drawLighthouses(ctx, cam, time);
  drawDressing(ctx, cam, time);
  drawRings(ctx, cam, flight, time);
  drawClouds(ctx, cam, time);
  if (view === 'chase') drawCourier(ctx, flight, time);
  drawVignette(ctx);
  return cam;
}

function drawSky(ctx, cam, time) {
  const horizonY = VIEW.height / 2 + Math.tan(cam.pitch) * cam.focal;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizonY, 1));
  sky.addColorStop(0, PALETTE.zenith);
  sky.addColorStop(0.45, PALETTE.midSky);
  sky.addColorStop(0.8, '#d96a6b');
  sky.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Last stars fading in the indigo overhead.
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 173.3) % VIEW.width + VIEW.width) % VIEW.width;
    const y = ((i * 97.7) % (VIEW.height * 0.34));
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.globalAlpha = twinkle * (1 - y / (VIEW.height * 0.4));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The sun, low in the north-east, with a wide apricot glow.
  const sun = project(cam,
    cam.x + Math.sin(SUN.azimuth) * 6000,
    cam.y + Math.tan(SUN.elevation) * 6000 - 140,
    cam.z + Math.cos(SUN.azimuth) * 6000);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 430);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255,166,88,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 430, sun.y - 430, 860, 860);
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 44, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sunCore;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 58, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,220,160,0.65)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
}

function drawSea(ctx, cam, flight, time) {
  const horizonY = VIEW.height / 2 + Math.tan(cam.pitch) * cam.focal;
  const sea = ctx.createLinearGradient(0, horizonY, 0, VIEW.height);
  sea.addColorStop(0, '#2a6a8a');
  sea.addColorStop(0.25, PALETTE.seaFar);
  sea.addColorStop(1, PALETTE.seaNear);
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(0, horizonY - 2), VIEW.width, VIEW.height);

  // Sun glitter: a sparkling path of wave crests under the sun.
  ctx.fillStyle = PALETTE.foam;
  for (let i = 0; i < 240; i += 1) {
    const lane = ((i * 37.7) % 1 - 0.5) * 900;
    const along = 120 + ((i * 613.3 + time * 26) % 2600);
    const wx = flight.x + Math.sin(SUN.azimuth) * along + Math.cos(SUN.azimuth) * lane;
    const wz = flight.z + Math.cos(SUN.azimuth) * along - Math.sin(SUN.azimuth) * lane;
    if (groundHeight(wx, wz) > 1) continue;
    const p = project(cam, wx, 0, wz);
    if (!p || p.y < horizonY) continue;
    ctx.globalAlpha = 0.16 + 0.5 * Math.abs(Math.sin(time * 1.6 + i * 2.4));
    ctx.fillRect(p.x, p.y, Math.max(2, p.scale * 7), Math.max(1, p.scale * 1.1));
  }
  ctx.globalAlpha = 1;

  // Gentle swell lines sweeping past below.
  ctx.strokeStyle = 'rgba(159,216,232,0.20)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row += 1) {
    const dist = 90 + row * row * 26 + (time * 14) % 26;
    ctx.beginPath();
    let started = false;
    for (let s = -10; s <= 10; s += 1) {
      const wx = flight.x + Math.sin(flight.heading) * dist + Math.cos(flight.heading) * s * 90;
      const wz = flight.z + Math.cos(flight.heading) * dist - Math.sin(flight.heading) * s * 90;
      const p = project(cam, wx, 0, wz);
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

const PROFILE = [1, 0.8, 0.58, 0.36, 0.16, 0.02];
function islandHeight(isle, frac) {
  const dome = 0.5 + 0.5 * Math.cos(frac * Math.PI);
  return isle.h * Math.pow(dome, 1.35);
}

function drawIslands(ctx, cam, time) {
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isle of sorted) {
    const segments = 30;
    for (let band = 0; band < PROFILE.length - 1; band += 1) {
      const f0 = PROFILE[band];
      const f1 = PROFILE[band + 1];
      for (let s = 0; s < segments; s += 1) {
        const a0 = (s / segments) * Math.PI * 2;
        const a1 = ((s + 1) / segments) * Math.PI * 2;
        const wobble = 1 + 0.09 * Math.sin(a0 * 3 + isle.x) + 0.05 * Math.sin(a0 * 7 + isle.z);
        const pt = (angle, frac) => project(cam,
          isle.x + Math.cos(angle) * isle.r * frac * wobble,
          islandHeight(isle, frac) - (frac === 1 ? 2 : 0),
          isle.z + Math.sin(angle) * isle.r * frac * wobble);
        const midAngle = (a0 + a1) / 2;
        const sunFace = 0.72 + 0.45 * Math.max(0, Math.cos(midAngle - SUN.azimuth + Math.PI / 2));
        let base = PALETTE.grassLow;
        if (band === 0) base = PALETTE.sand;
        else if (isle.kind === 'volcano') base = band > 3 ? PALETTE.rock : PALETTE.volcano;
        else if (band > 2) base = PALETTE.grassHigh;
        else if (band === 2) base = '#4c8a52';
        poly(ctx, [pt(a0, f0), pt(a1, f0), pt(a1, f1), pt(a0, f1)], shade(base, sunFace));
      }
    }
    if (isle.kind === 'volcano') drawVolcanoTop(ctx, cam, isle, time);
    // Foam collar where the island meets the sea.
    ctx.strokeStyle = 'rgba(255,240,214,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let s = 0; s <= 40; s += 1) {
      const a = (s / 40) * Math.PI * 2;
      const wobble = 1 + 0.09 * Math.sin(a * 3 + isle.x) + 0.05 * Math.sin(a * 7 + isle.z);
      const p = project(cam, isle.x + Math.cos(a) * isle.r * wobble, 0.4,
        isle.z + Math.sin(a) * isle.r * wobble);
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

function drawVolcanoTop(ctx, cam, isle, time) {
  const crater = project(cam, isle.x, isle.h + 2, isle.z);
  if (!crater) return;
  const r = Math.max(4, crater.scale * 52);
  ctx.beginPath();
  ctx.ellipse(crater.x, crater.y, r, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2c2233';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(crater.x, crater.y, r * 0.62, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.lava;
  ctx.fill();
  // Smoke puffs drifting west on the dawn breeze.
  for (let i = 0; i < 7; i += 1) {
    const rise = ((time * 9 + i * 34) % 240);
    const puff = project(cam, isle.x - rise * 0.55, isle.h + 16 + rise, isle.z + Math.sin(i * 2.1) * 14);
    if (!puff) continue;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, Math.max(3, puff.scale * (16 + rise * 0.22)), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(226,204,214,${0.34 - rise / 900})`;
    ctx.fill();
  }
}

function drawRunway(ctx, cam, time) {
  const y = RUNWAY.y + 0.6;
  const corners = [
    project(cam, RUNWAY.x - RUNWAY.halfWidth, y, RUNWAY.z0),
    project(cam, RUNWAY.x + RUNWAY.halfWidth, y, RUNWAY.z0),
    project(cam, RUNWAY.x + RUNWAY.halfWidth, y, RUNWAY.z1),
    project(cam, RUNWAY.x - RUNWAY.halfWidth, y, RUNWAY.z1),
  ];
  poly(ctx, corners, '#3a3f4a');
  // Centreline dashes and threshold piano keys.
  ctx.fillStyle = '#f6e7c8';
  for (let z = RUNWAY.z0 + 26; z < RUNWAY.z1 - 20; z += 52) {
    poly(ctx, [
      project(cam, RUNWAY.x - 1.6, y + 0.2, z), project(cam, RUNWAY.x + 1.6, y + 0.2, z),
      project(cam, RUNWAY.x + 1.6, y + 0.2, z + 26), project(cam, RUNWAY.x - 1.6, y + 0.2, z + 26),
    ], '#f6e7c8');
  }
  for (let i = -3; i <= 3; i += 1) {
    if (i === 0) continue;
    poly(ctx, [
      project(cam, RUNWAY.x + i * 6.4 - 1.8, y + 0.2, RUNWAY.z0 + 6),
      project(cam, RUNWAY.x + i * 6.4 + 1.8, y + 0.2, RUNWAY.z0 + 6),
      project(cam, RUNWAY.x + i * 6.4 + 1.8, y + 0.2, RUNWAY.z0 + 40),
      project(cam, RUNWAY.x + i * 6.4 - 1.8, y + 0.2, RUNWAY.z0 + 40),
    ], '#ffffff');
  }
  // Edge lights twinkling along the strip.
  for (let z = RUNWAY.z0; z <= RUNWAY.z1; z += 55) {
    for (const side of [-1, 1]) {
      const p = project(cam, RUNWAY.x + side * (RUNWAY.halfWidth + 3), y + 1.4, z);
      if (!p) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 1.5), 0, Math.PI * 2);
      ctx.fillStyle = Math.sin(time * 3 + z) > 0 ? PALETTE.amber : '#fff3c4';
      ctx.fill();
    }
  }
}

function drawLighthouses(ctx, cam, time) {
  for (const light of LIGHTHOUSES) {
    const top = light.base + light.height;
    const bands = 5;
    for (let i = 0; i < bands; i += 1) {
      const y0 = light.base + (light.height / bands) * i;
      const y1 = light.base + (light.height / bands) * (i + 1);
      const w0 = 13 - i * 1.3;
      const w1 = 13 - (i + 1) * 1.3;
      poly(ctx, [
        project(cam, light.x - w0, y0, light.z), project(cam, light.x + w0, y0, light.z),
        project(cam, light.x + w1, y1, light.z), project(cam, light.x - w1, y1, light.z),
      ], i % 2 ? '#f2ead8' : PALETTE.hull);
    }
    const lamp = project(cam, light.x, top + 7, light.z);
    if (!lamp) continue;
    poly(ctx, [
      project(cam, light.x - 9, top, light.z), project(cam, light.x + 9, top, light.z),
      project(cam, light.x, top + 17, light.z),
    ], PALETTE.ink);
    // Sweeping beam, two cones of dawn-piercing light.
    const sweep = time * 0.55 + light.x;
    for (const dir of [0, Math.PI]) {
      const endX = light.x + Math.sin(sweep + dir) * 620;
      const endZ = light.z + Math.cos(sweep + dir) * 620;
      const end = project(cam, endX, top - 26, endZ);
      if (!end) continue;
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y);
      ctx.lineTo(end.x, end.y - 26 * end.scale);
      ctx.lineTo(end.x, end.y + 26 * end.scale);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,236,170,0.16)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, Math.max(2.5, lamp.scale * 5), 0, Math.PI * 2);
    ctx.fillStyle = '#fff6cf';
    ctx.fill();
  }
}

function drawDressing(ctx, cam, time) {
  const items = [];
  for (const tree of TREES) items.push({ ...tree, kind: 'tree' });
  for (const house of HOUSES) items.push({ ...house, kind: 'house' });
  for (const boat of BOATS) {
    items.push({ x: boat.x + ((time * boat.drift) % 300), z: boat.z, y: 0, kind: 'boat' });
  }
  items.sort((a, b) => Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const item of items) {
    const base = project(cam, item.x, item.y, item.z);
    if (!base || base.z > 3200) continue;
    if (item.kind === 'tree') drawTree(ctx, base, item);
    else if (item.kind === 'house') drawHouse(ctx, base, item);
    else drawBoat(ctx, base, time);
  }
  // Gulls wheeling over the lighthouse island.
  const isle = ISLANDS[2];
  ctx.strokeStyle = 'rgba(255,250,238,0.9)';
  ctx.lineWidth = 2;
  for (const gull of GULLS) {
    const a = gull.phase + time * 0.16;
    const p = project(cam, isle.x + Math.cos(a) * gull.radius,
      gull.height + Math.sin(time + gull.phase) * 6, isle.z + Math.sin(a) * gull.radius);
    if (!p) continue;
    const wing = Math.max(3, p.scale * 7) * (0.6 + 0.4 * Math.sin(time * 6 + gull.phase));
    ctx.beginPath();
    ctx.moveTo(p.x - wing, p.y - wing * 0.35);
    ctx.quadraticCurveTo(p.x, p.y + wing * 0.3, p.x + wing, p.y - wing * 0.35);
    ctx.stroke();
  }
}

function drawTree(ctx, base, tree) {
  const h = tree.s * base.scale;
  if (h < 2) return;
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = Math.max(1, base.scale * 1.6);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(base.x + h * 0.12, base.y - h);
  ctx.stroke();
  ctx.fillStyle = tree.palm ? '#2f7d4f' : '#256b43';
  if (tree.palm) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI - 0.2;
      ctx.beginPath();
      ctx.moveTo(base.x + h * 0.12, base.y - h);
      ctx.quadraticCurveTo(
        base.x + h * 0.12 + Math.cos(a) * h * 0.7, base.y - h - Math.sin(a) * h * 0.42,
        base.x + h * 0.12 + Math.cos(a) * h * 1.05, base.y - h - Math.sin(a) * h * 0.1);
      ctx.strokeStyle = '#2f7d4f';
      ctx.lineWidth = Math.max(1, base.scale * 1.8);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(base.x - h * 0.42, base.y - h * 0.25);
    ctx.lineTo(base.x + h * 0.42, base.y - h * 0.25);
    ctx.lineTo(base.x + h * 0.1, base.y - h * 1.25);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHouse(ctx, base, house) {
  const w = house.w * base.scale;
  const h = house.h * base.scale;
  if (w < 2) return;
  ctx.fillStyle = '#e9dcc3';
  ctx.fillRect(base.x - w / 2, base.y - h, w, h);
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.62, base.y - h);
  ctx.lineTo(base.x + w * 0.62, base.y - h);
  ctx.lineTo(base.x, base.y - h * 1.55);
  ctx.closePath();
  ctx.fillStyle = '#a34a3a';
  ctx.fill();
  if (house.lit) {
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(base.x - w * 0.28, base.y - h * 0.68, w * 0.2, h * 0.3);
    ctx.fillRect(base.x + w * 0.1, base.y - h * 0.68, w * 0.2, h * 0.3);
  }
}

function drawBoat(ctx, base, time) {
  const w = 30 * base.scale;
  if (w < 2) return;
  ctx.strokeStyle = 'rgba(255,240,214,0.5)';
  ctx.lineWidth = Math.max(1, base.scale * 2);
  ctx.beginPath();
  ctx.moveTo(base.x - w * 1.7, base.y + w * 0.12);
  ctx.lineTo(base.x - w * 0.4, base.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.55, base.y);
  ctx.lineTo(base.x + w * 0.55, base.y);
  ctx.lineTo(base.x + w * 0.36, base.y - w * 0.24);
  ctx.lineTo(base.x - w * 0.36, base.y - w * 0.24);
  ctx.closePath();
  ctx.fillStyle = '#7a4a34';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - w * 0.24);
  ctx.lineTo(base.x, base.y - w * 1.05);
  ctx.lineTo(base.x + w * 0.52, base.y - w * 0.28);
  ctx.closePath();
  ctx.fillStyle = 'rgba(246,231,200,0.95)';
  ctx.fill();
}

function drawRings(ctx, cam, flight, time) {
  const goal = objective(flight);
  // Beacon pillar of light over the current objective.
  const beaconTop = project(cam, goal.target.x, goal.target.y + 260, goal.target.z);
  const beaconBase = project(cam, goal.target.x, Math.max(0, goal.target.y - 120), goal.target.z);
  if (beaconTop && beaconBase) {
    const grad = ctx.createLinearGradient(0, beaconTop.y, 0, beaconBase.y);
    grad.addColorStop(0, 'rgba(255,211,77,0)');
    grad.addColorStop(0.5, 'rgba(255,211,77,0.18)');
    grad.addColorStop(1, 'rgba(255,211,77,0)');
    ctx.fillStyle = grad;
    const half = Math.min(22, Math.max(3, beaconBase.scale * 9));
    ctx.fillRect(beaconBase.x - half, beaconTop.y, half * 2, beaconBase.y - beaconTop.y);
  }
  RINGS.forEach((ring, index) => {
    const done = index < flight.ring;
    const active = index === flight.ring;
    const radius = 34 * (active ? 1 + Math.sin(time * 3.2) * 0.03 : 1);
    ctx.beginPath();
    let started = false;
    for (let s = 0; s <= 44; s += 1) {
      const a = (s / 44) * Math.PI * 2;
      const p = project(cam, ring.x + Math.cos(a) * radius, ring.y + Math.sin(a) * radius, ring.z);
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = done ? 'rgba(126,231,135,0.5)' : active ? PALETTE.ring : PALETTE.ringDim;
    ctx.lineWidth = active ? 9 : 5;
    ctx.shadowColor = active ? 'rgba(255,190,60,0.9)' : 'transparent';
    ctx.shadowBlur = active ? 22 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (active) {
      const top = project(cam, ring.x, ring.y + radius + 16, ring.z);
      if (top) {
        ctx.fillStyle = PALETTE.ring;
        ctx.font = `700 ${Math.min(30, Math.max(15, top.scale * 30))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`RING ${index + 1}`, top.x, top.y);
      }
    }
  });
}

function drawClouds(ctx, cam, time) {
  const sorted = [...CLOUDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const cloud of sorted) {
    const x = cloud.x + ((time * cloud.drift) % 240);
    const p = project(cam, x, cloud.y, cloud.z);
    if (!p) continue;
    const w = cloud.s * p.scale;
    if (w < 8) continue;
    for (let i = 0; i < 6; i += 1) {
      const ox = (i - 2.5) * w * 0.24;
      const oy = Math.sin(i * 1.7 + cloud.z) * w * 0.05;
      const r = w * (0.3 - Math.abs(i - 2.5) * 0.045);
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? PALETTE.cloud : 'rgba(255,226,204,0.9)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + w * 0.09, w * 0.62, w * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.cloudShade;
    ctx.fill();
  }
}

// The courier herself, seen from just behind and above: cream wings,
// red fuselage, spinning prop disc, mail sack stripe, fixed gear.
export function drawCourier(ctx, flight, time) {
  const cx = VIEW.width / 2 + Math.sin(flight.roll) * 26;
  const cy = VIEW.height * 0.66 - flight.pitch * 60;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.roll * 0.82);
  const squash = 1 - Math.abs(flight.pitch) * 0.18;
  ctx.scale(1, squash);

  // Tailplane and fin.
  ctx.fillStyle = PALETTE.hullDark;
  ctx.beginPath();
  ctx.moveTo(-58, 34); ctx.lineTo(58, 34); ctx.lineTo(44, 48); ctx.lineTo(-44, 48);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, 40); ctx.lineTo(7, 40); ctx.lineTo(4, -2); ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fillStyle = PALETTE.hull;
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(-7, 22, 14, 7);

  // Main wing, cream with red tips, slight dihedral.
  const wing = ctx.createLinearGradient(-215, 0, 215, 0);
  wing.addColorStop(0, PALETTE.hull);
  wing.addColorStop(0.14, PALETTE.cream);
  wing.addColorStop(0.5, '#fff6dd');
  wing.addColorStop(0.86, PALETTE.cream);
  wing.addColorStop(1, PALETTE.hull);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-218, -16); ctx.lineTo(-30, 6); ctx.lineTo(30, 6); ctx.lineTo(218, -16);
  ctx.lineTo(206, 4); ctx.lineTo(28, 24); ctx.lineTo(-28, 24); ctx.lineTo(-206, 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Aileron lines and roundels.
  ctx.strokeStyle = 'rgba(120,70,50,0.5)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 120, -6); ctx.lineTo(side * 196, -13);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side * 158, -4, 15, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.hull;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 158, -4, 8, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.cream;
    ctx.fill();
  }

  // Fuselage tapering to the tail, mail stripe along the spine.
  const body = ctx.createLinearGradient(0, -46, 0, 52);
  body.addColorStop(0, '#e0574b');
  body.addColorStop(0.55, PALETTE.hull);
  body.addColorStop(1, PALETTE.hullDark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(27, -44, 30, -6, 19, 26);
  ctx.bezierCurveTo(13, 44, 6, 52, 0, 54);
  ctx.bezierCurveTo(-6, 52, -13, 44, -19, 26);
  ctx.bezierCurveTo(-30, -6, -27, -44, 0, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(-4, -18, 8, 62);

  // Canopy glass with a dawn glint, pilot silhouette inside.
  ctx.beginPath();
  ctx.ellipse(0, -22, 15, 24, 0, 0, Math.PI * 2);
  const glass = ctx.createLinearGradient(-15, -46, 15, 0);
  glass.addColorStop(0, '#d8f4fb');
  glass.addColorStop(0.5, PALETTE.glass);
  glass.addColorStop(1, '#4a7d96');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -16, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(32,38,58,0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -40); ctx.quadraticCurveTo(-13, -24, -8, -8);
  ctx.stroke();

  // Fixed landing gear with spats.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#333a4a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 17, 18); ctx.lineTo(side * 34, 46);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * 37, 52, 10, 14, side * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.hullDark;
    ctx.fill();
  }

  // Propeller disc, blurred blades and spinner ahead of the nose.
  ctx.beginPath();
  ctx.ellipse(0, -58, 62, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,36,44,0.20)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,28,36,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    const a = time * 34 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(Math.cos(a) * 60, -58 + Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, -58, 9, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.restore();
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
  grad.addColorStop(0, 'rgba(10,14,30,0)');
  grad.addColorStop(1, 'rgba(10,14,30,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
