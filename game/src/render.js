// The Last Light — canvas rendering. One painted night scene: dusk sky, moon,
// sea, cliff, lighthouse, cottage, and the keeper with her lantern; the UI
// bars top and bottom; the dialogue box and the inventory strip. Everything is
// drawn from the world state, so a screenshot is a frame of the real game.
import { DIALOGUE, HOTSPOTS, INVENTORY, ITEMS, TOPBAR, VIEW } from './config.js';
import { objectiveStates, objectivesDone, scoreOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawStars(ctx, world, time) {
  for (const st of world.stars) {
    const a = 0.3 + 0.7 * Math.abs(Math.sin(time * 0.6 + st.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx) {
  const g = ctx.createRadialGradient(700, 100, 10, 700, 100, 90);
  g.addColorStop(0, 'rgba(244, 230, 190, 0.55)');
  g.addColorStop(1, 'rgba(244, 230, 190, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(600, 0, 200, 200);
  ctx.fillStyle = '#f2e3b3';
  ctx.beginPath();
  ctx.arc(700, 100, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 170, 120, 0.5)';
  ctx.beginPath();
  ctx.arc(690, 92, 6, 0, Math.PI * 2);
  ctx.arc(710, 110, 4, 0, Math.PI * 2);
  ctx.arc(704, 88, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, world) {
  ctx.fillStyle = 'rgba(120, 110, 160, 0.35)';
  for (const c of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.w * 0.25, c.y + 6, c.w / 3, c.h / 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 380, 0, 480);
  g.addColorStop(0, '#1d3350');
  g.addColorStop(1, '#0c1a2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 380, 1280, 100);
  // Moonlight path on the water.
  ctx.fillStyle = 'rgba(242, 227, 179, 0.10)';
  ctx.beginPath();
  ctx.moveTo(640, 380);
  ctx.lineTo(760, 380);
  ctx.lineTo(820, 480);
  ctx.lineTo(580, 480);
  ctx.closePath();
  ctx.fill();
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(150, 190, 230, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = 396 + row * 20;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 16) {
      const yy = y + Math.sin(x / 90 + time * 0.9 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Three distant ships, waiting on the light.
  for (const s of world.ships) {
    const bob = Math.sin(time * 0.7 + s.bob) * 2;
    const x = s.x;
    const y = s.y + bob;
    ctx.fillStyle = '#0a1424';
    ctx.fillRect(x - 26 * s.s, y, 52 * s.s, 10 * s.s);
    ctx.fillRect(x - 4 * s.s, y - 26 * s.s, 3 * s.s, 26 * s.s);
    ctx.fillRect(x + 8 * s.s, y - 18 * s.s, 3 * s.s, 18 * s.s);
    ctx.fillStyle = 'rgba(242, 227, 179, 0.85)';
    ctx.fillRect(x - 20 * s.s, y - 8 * s.s, 4 * s.s, 4 * s.s);
  }
}

function drawLighthouse(ctx, world, time) {
  // Tower: white bands and rust-red bands, tapering upward.
  const bands = [
    { y0: 470, y1: 520, c: '#e8ddc8' },
    { y0: 420, y1: 470, c: '#a8433a' },
    { y0: 360, y1: 420, c: '#e8ddc8' },
    { y0: 300, y1: 360, c: '#a8433a' },
    { y0: 240, y1: 300, c: '#e8ddc8' },
    { y0: 170, y1: 240, c: '#a8433a' },
  ];
  for (const b of bands) {
    // The tower tapers as it rises: wide at the cliff, narrow at the lamp room.
    const w0 = 62 + 24 * ((b.y0 - 92) / 428);
    const w1 = 62 + 24 * ((b.y1 - 92) / 428);
    const x0 = 433 - w0 / 2;
    const x1 = 433 - w1 / 2;
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.moveTo(x0, b.y0);
    ctx.lineTo(x0 + w0, b.y0);
    ctx.lineTo(x1 + w1, b.y1);
    ctx.lineTo(x1, b.y1);
    ctx.closePath();
    ctx.fill();
  }
  // Weathering streaks on the tower.
  ctx.fillStyle = 'rgba(60, 50, 40, 0.18)';
  for (let i = 0; i < 6; i += 1) {
    const x = 410 + i * 9;
    ctx.fillRect(x, 240 + (i % 3) * 60, 3, 90);
  }
  // Gallery deck and rail.
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(382, 164, 102, 10);
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(386, 164);
  ctx.lineTo(386, 146);
  ctx.moveTo(478, 164);
  ctx.lineTo(478, 146);
  ctx.moveTo(386, 146);
  ctx.lineTo(478, 146);
  ctx.stroke();
  ctx.lineWidth = 1;
  // Lamp room: glass panes around the lamp.
  const lit = world.lampLit;
  const glow = lit ? 0.85 + 0.15 * Math.sin(time * 3) : 0.25;
  const lg = ctx.createRadialGradient(433, 128, 4, 433, 128, 90);
  lg.addColorStop(0, `rgba(255, 214, 130, ${0.55 * glow + 0.25})`);
  lg.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(343, 38, 180, 180);
  ctx.fillStyle = lit ? '#ffe9a8' : '#3a4a5e';
  ctx.fillRect(396, 100, 74, 62);
  ctx.fillStyle = lit ? '#fff6d8' : '#ffd166';
  ctx.beginPath();
  ctx.arc(433, 131, lit ? 14 : 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 4;
  ctx.strokeRect(396, 100, 74, 62);
  ctx.beginPath();
  ctx.moveTo(433, 100);
  ctx.lineTo(433, 162);
  ctx.stroke();
  ctx.lineWidth = 1;
  // Dome roof.
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.moveTo(388, 100);
  ctx.quadraticCurveTo(433, 62, 478, 100);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(433, 72, 5, 0, Math.PI * 2);
  ctx.fill();
  // The beam, once the lamp is lit: a slow turning wedge of light.
  if (lit) {
    const ang = -0.5 + Math.sin(time * 0.35) * 0.55;
    const bx = 433;
    const by = 131;
    const len = 700;
    const spread = 0.16;
    const bg = ctx.createLinearGradient(bx, by, bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
    bg.addColorStop(0, 'rgba(255, 226, 150, 0.55)');
    bg.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang - spread) * len, by + Math.sin(ang - spread) * len);
    ctx.lineTo(bx + Math.cos(ang + spread) * len, by + Math.sin(ang + spread) * len);
    ctx.closePath();
    ctx.fill();
  }
  // Base door: arched, dark wood; opens once unlocked.
  ctx.fillStyle = world.doorUnlocked ? '#1c1410' : '#5a3d24';
  ctx.beginPath();
  ctx.moveTo(388, 540);
  ctx.lineTo(388, 468);
  ctx.quadraticCurveTo(421, 448, 454, 468);
  ctx.lineTo(454, 540);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineWidth = 1;
  if (!world.doorUnlocked) {
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(446, 505, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b5636';
    ctx.fillRect(440, 495, 4, 12);
    ctx.strokeStyle = 'rgba(30, 20, 12, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(410, 470);
    ctx.lineTo(410, 540);
    ctx.moveTo(432, 462);
    ctx.lineTo(432, 540);
    ctx.stroke();
    ctx.lineWidth = 1;
  } else {
    ctx.fillStyle = 'rgba(255, 214, 130, 0.5)';
    ctx.fillRect(394, 470, 54, 70);
  }
  // Stone step at the door.
  ctx.fillStyle = '#6a6258';
  ctx.fillRect(382, 538, 84, 7);
}

function drawCottage(ctx, world) {
  // Walls, warm stone.
  ctx.fillStyle = '#8a7a5e';
  ctx.fillRect(836, 452, 248, 88);
  ctx.fillStyle = 'rgba(60, 50, 40, 0.25)';
  for (let i = 0; i < 8; i += 1) ctx.fillRect(844 + i * 30, 470 + (i % 2) * 34, 22, 3);
  // Roof: dark slate, snow-dusted ridge.
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(820, 454);
  ctx.lineTo(960, 402);
  ctx.lineTo(1100, 454);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 244, 255, 0.5)';
  ctx.fillRect(946, 402, 28, 5);
  // Warm window.
  ctx.fillStyle = '#ffdf8e';
  ctx.fillRect(872, 460, 58, 46);
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 3;
  ctx.strokeRect(872, 460, 58, 46);
  ctx.beginPath();
  ctx.moveTo(901, 460);
  ctx.lineTo(901, 506);
  ctx.moveTo(872, 483);
  ctx.lineTo(930, 483);
  ctx.stroke();
  ctx.lineWidth = 1;
  const wg = ctx.createRadialGradient(901, 483, 4, 901, 483, 70);
  wg.addColorStop(0, 'rgba(255, 223, 142, 0.35)');
  wg.addColorStop(1, 'rgba(255, 223, 142, 0)');
  ctx.fillStyle = wg;
  ctx.fillRect(831, 413, 140, 140);
  // Cottage door.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(1010, 470, 52, 70);
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 2;
  ctx.strokeRect(1010, 470, 52, 70);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(1054, 508, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1;
  // Chimney with a thread of smoke.
  ctx.fillStyle = '#6a6258';
  ctx.fillRect(1036, 392, 20, 44);
  ctx.fillStyle = 'rgba(200, 200, 210, 0.35)';
  ctx.beginPath();
  ctx.ellipse(1052, 378, 8, 12, 0.2, 0, Math.PI * 2);
  ctx.ellipse(1060, 362, 10, 14, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawChest(ctx, world) {
  ctx.fillStyle = '#6a4a28';
  roundRect(ctx, 772, 498, 88, 44, 6);
  ctx.fill();
  ctx.fillStyle = world.keyFound ? '#4a3018' : '#7d5a30';
  ctx.beginPath();
  ctx.moveTo(772, 500);
  ctx.lineTo(772, 512);
  ctx.quadraticCurveTo(816, 488, 860, 512);
  ctx.lineTo(860, 500);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 2;
  roundRect(ctx, 772, 498, 88, 44, 6);
  ctx.stroke();
  ctx.strokeStyle = '#c9a227';
  ctx.beginPath();
  ctx.moveTo(772, 516);
  ctx.lineTo(860, 516);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(810, 508, 12, 14);
  ctx.lineWidth = 1;
}

function drawBarrel(ctx) {
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.ellipse(1147, 478, 29, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(1118, 478, 58, 62);
  ctx.beginPath();
  ctx.ellipse(1147, 540, 29, 8, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(1147, 478, 29, 8, 0, 0, Math.PI * 2);
  ctx.moveTo(1118, 478);
  ctx.lineTo(1118, 540);
  ctx.moveTo(1176, 478);
  ctx.lineTo(1176, 540);
  ctx.stroke();
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1118, 496);
  ctx.lineTo(1176, 496);
  ctx.moveTo(1118, 522);
  ctx.lineTo(1176, 522);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawTelescope(ctx, time) {
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, 540);
  ctx.lineTo(138, 492);
  ctx.moveTo(150, 540);
  ctx.lineTo(162, 492);
  ctx.moveTo(150, 540);
  ctx.lineTo(150, 490);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.save();
  ctx.translate(150, 488);
  ctx.rotate(-0.6 + Math.sin(time * 0.3) * 0.02);
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(-34, -7, 62, 14);
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(24, -9, 14, 18);
  ctx.fillStyle = 'rgba(180, 210, 255, 0.7)';
  ctx.fillRect(-38, -5, 6, 10);
  ctx.restore();
}

function drawKeeper(ctx, world, time) {
  const x = 567;
  const y = 540;
  const sway = Math.sin(time * 0.8) * 1.5;
  // Long coat.
  ctx.fillStyle = '#31404f';
  ctx.beginPath();
  ctx.moveTo(x - 16 + sway, y);
  ctx.lineTo(x - 12 + sway, y - 62);
  ctx.lineTo(x + 12 + sway, y - 62);
  ctx.lineTo(x + 16 + sway, y);
  ctx.closePath();
  ctx.fill();
  // Shoulders, head, hair, wide-brim hat.
  ctx.fillStyle = '#31404f';
  ctx.beginPath();
  ctx.arc(x + sway, y - 66, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + sway, y - 82, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a28';
  ctx.beginPath();
  ctx.arc(x + sway, y - 84, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.ellipse(x + sway, y - 92, 17, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 9 + sway, y - 104, 18, 12);
  // Scarf, blown by the sea wind.
  ctx.fillStyle = '#a8433a';
  ctx.fillRect(x - 12 + sway, y - 70, 24, 5);
  ctx.beginPath();
  ctx.moveTo(x - 10 + sway, y - 68);
  ctx.quadraticCurveTo(x - 26 + sway, y - 62 + Math.sin(time * 2) * 3, x - 30 + sway, y - 56);
  ctx.lineTo(x - 24 + sway, y - 52);
  ctx.quadraticCurveTo(x - 16 + sway, y - 60, x - 10 + sway, y - 63);
  ctx.closePath();
  ctx.fill();
  // Lantern in her hand: warm light that breathes.
  const flick = 0.75 + 0.25 * Math.sin(time * 5.3) * Math.sin(time * 2.1);
  const lg = ctx.createRadialGradient(x + 26, y - 40, 2, x + 26, y - 40, 46);
  lg.addColorStop(0, `rgba(255, 200, 110, ${0.5 * flick})`);
  lg.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(x - 20, y - 86, 92, 92);
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 14 + sway, y - 58);
  ctx.lineTo(x + 26, y - 44);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(x + 20, y - 48, 12, 16);
  ctx.fillStyle = `rgba(255, 214, 130, ${0.65 + 0.35 * flick})`;
  ctx.fillRect(x + 22, y - 46, 8, 12);
}

function drawGull(ctx, world, time) {
  if (world.gullGone) {
    // Flapping away to the right, high over the sea.
    const p = clamp(1 - world.gullTimer / 20, 0, 1);
    const x = 960 + p * 320;
    const y = 408 - p * 130 + Math.sin(time * 6) * 4;
    const flap = Math.sin(time * 10) * 10;
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.quadraticCurveTo(x - 4, y - 6 - flap, x, y);
    ctx.quadraticCurveTo(x + 4, y - 6 - flap, x + 12, y);
    ctx.stroke();
    ctx.lineWidth = 1;
    return;
  }
  const x = 966;
  const y = 404 + Math.sin(time * 1.2) * 1.5;
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(x, y, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 10, y - 6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33a';
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 7);
  ctx.lineTo(x + 20, y - 5);
  ctx.lineTo(x + 14, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.arc(x + 11, y - 7, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCliff(ctx, world) {
  const g = ctx.createLinearGradient(0, 470, 0, 556);
  g.addColorStop(0, '#3d3a33');
  g.addColorStop(1, '#1e1c18');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 556);
  ctx.lineTo(0, 500);
  ctx.quadraticCurveTo(200, 468, 420, 486);
  ctx.quadraticCurveTo(640, 500, 820, 482);
  ctx.quadraticCurveTo(1060, 466, 1280, 492);
  ctx.lineTo(1280, 556);
  ctx.closePath();
  ctx.fill();
  // Tufts of sea grass.
  ctx.strokeStyle = 'rgba(120, 140, 90, 0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const x = 40 + i * 92;
    const y = 492 + (i % 3) * 12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 12);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y - 14);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 7, y - 10);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  // Speckles baked into the rock.
  for (const s of world.speckles) {
    ctx.fillStyle = s.shade > 0.5 ? 'rgba(220, 210, 190, 0.25)' : 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The worn path from the cottage to the lighthouse.
  ctx.fillStyle = 'rgba(200, 180, 140, 0.28)';
  ctx.beginPath();
  ctx.ellipse(700, 540, 300, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHotspotMarkers(ctx, world, time) {
  if (!world.showLabels) return;
  for (let i = 0; i < HOTSPOTS.length; i += 1) {
    const h = HOTSPOTS[i];
    const cx = h.x + h.w / 2;
    const cy = h.y + h.h / 2;
    const isHover = world.hover === h.id;
    const isFocus = world.focusIndex === i;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + i * 1.3);
    const r = 7 + pulse * 4;
    ctx.globalAlpha = isHover || isFocus ? 0.95 : 0.45 + 0.25 * pulse;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = isHover || isFocus ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (isHover || isFocus) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
      ctx.lineWidth = 2;
      roundRect(ctx, h.x - 3, h.y - 3, h.w + 6, h.h + 6, 8);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.font = '600 13px system-ui, sans-serif';
      const tw = ctx.measureText(h.label).width;
      const lx = clamp(cx - tw / 2 - 8, 8, 1280 - tw - 16);
      const ly = clamp(h.y - 30, 48, 540);
      ctx.fillStyle = 'rgba(10, 12, 24, 0.88)';
      roundRect(ctx, lx, ly, tw + 16, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.label, lx + 8, ly + 11);
      ctx.textBaseline = 'alphabetic';
    }
  }
}

function drawTopBar(ctx, world, muted) {
  ctx.fillStyle = '#0d0f1c';
  ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE LAST LIGHT', 24, 29);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Greyhook Light  ·  a point and click tale of one long night', 190, 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText(`${objectivesDone(world)}/3 done   ·   ${world.clicks} clicks`, 1070, 28);
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText(muted ? 'M: sound off' : 'M: sound on  ·  H: hints', 1264, 28);
  ctx.textAlign = 'left';
}

function drawObjectives(ctx, world) {
  const list = objectiveStates(world);
  ctx.fillStyle = 'rgba(10, 12, 24, 0.72)';
  roundRect(ctx, 968, 56, 288, 30 + list.length * 24, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('TONIGHT', 984, 78);
  ctx.font = '13px system-ui, sans-serif';
  list.forEach((o, i) => {
    const y = 100 + i * 24;
    ctx.fillStyle = o.done ? '#8fe6a8' : '#dfe8ff';
    ctx.fillText(o.done ? '✓' : '○', 984, y);
    ctx.fillStyle = o.done ? '#9fb2d8' : '#e8ecf5';
    if (o.done) ctx.globalAlpha = 0.75;
    ctx.fillText(o.text, 1004, y);
    ctx.globalAlpha = 1;
  });
}

function drawDialogue(ctx, world) {
  ctx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`${world.dialogue.speaker} —`, DIALOGUE.x + 18, DIALOGUE.y + 24);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '16px Georgia, serif';
  const lines = wrapText(ctx, world.dialogue.text, DIALOGUE.w - 36);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, DIALOGUE.x + 18, DIALOGUE.y + 50 + i * 22);
  });
}

function drawItemIcon(ctx, id, x, y, size) {
  const s = size / 48;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === ITEMS.oil.id) {
    ctx.fillStyle = '#b8c4d4';
    roundRect(ctx, 6, 14, 30, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#8a97a8';
    ctx.fillRect(30, 8, 12, 8);
    ctx.beginPath();
    ctx.moveTo(36, 8);
    ctx.lineTo(46, 2);
    ctx.lineTo(46, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(16, 4, 8, 8);
    ctx.fillStyle = '#e8a33a';
    ctx.fillRect(12, 24, 18, 8);
  } else if (id === ITEMS.note.id) {
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.moveTo(8, 4);
    ctx.lineTo(40, 4);
    ctx.lineTo(40, 36);
    ctx.lineTo(34, 44);
    ctx.lineTo(8, 44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a7a5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(34, 14);
    ctx.moveTo(14, 21);
    ctx.lineTo(34, 21);
    ctx.moveTo(14, 28);
    ctx.lineTo(28, 28);
    ctx.stroke();
  } else if (id === ITEMS.key.id) {
    ctx.strokeStyle = '#e8c25a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(16, 16, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(23, 23);
    ctx.lineTo(40, 40);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(33, 33);
    ctx.lineTo(38, 28);
    ctx.moveTo(37, 37);
    ctx.lineTo(42, 32);
    ctx.stroke();
  }
  ctx.restore();
}

function drawInventory(ctx, world) {
  ctx.fillStyle = '#0d0f1c';
  ctx.fillRect(INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('INVENTORY', 24, INVENTORY.y + 32);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Click an item to use it  ·  keys 1–3', 24, INVENTORY.y + 54);
  world.inventory.forEach((id, i) => {
    const x = 220 + i * 92;
    const y = INVENTORY.y + 8;
    const selected = world.selected === id;
    ctx.fillStyle = selected ? 'rgba(255, 209, 102, 0.25)' : 'rgba(255, 255, 255, 0.06)';
    roundRect(ctx, x, y, 64, 64, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(160, 180, 220, 0.4)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, x, y, 64, 64, 10);
    ctx.stroke();
    ctx.lineWidth = 1;
    drawItemIcon(ctx, id, x + 12, y + 4, 40);
    ctx.fillStyle = selected ? '#ffd166' : '#dfe8ff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ITEMS[id].name, x + 32, y + 56);
    ctx.textAlign = 'left';
  });
  // The hint line: what to do next, always in view.
  ctx.fillStyle = '#9fb2d8';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(hintText(world), 1256, INVENTORY.y + 32);
  ctx.textAlign = 'left';
}

function hintText(world) {
  if (!world.keyFound) return 'Something small and brass is hidden nearby.';
  if (!world.doorUnlocked) return 'The brass key should fit the lamp-room door.';
  if (!world.lampOiled) return 'The lamp is dry — the oil can is in your hand.';
  if (!world.lampLit) return 'The wick is oiled. Click the lamp to strike the match.';
  return 'The light is back.';
}

function drawTitleOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(7, 10, 24, 0.62)';
  ctx.fillRect(0, TOPBAR.h, VIEW.width, 512);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('THE LAST LIGHT', 640, 240);
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('A point and click tale of one long night at Greyhook Light', 640, 282);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4ea';
  ctx.fillText('The lamp has gone dark. Three ships are due before dawn.', 640, 322);
  ctx.fillText('Find the key. Open the door. Oil the lamp. Bring back the light.', 640, 348);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('— Click anywhere to begin —', 640, 408);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Mouse to point and click  ·  Tab + Enter to use the keyboard  ·  R to restart  ·  M for sound', 640, 440);
  ctx.textAlign = 'left';
}

function drawCompleteOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(7, 10, 24, 0.45)';
  ctx.fillRect(0, TOPBAR.h, VIEW.width, 512);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('THE LIGHT IS BACK', 640, 220);
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('The beam turns its slow circle over the water, and three ships turn for home.', 640, 258);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  const seconds = Math.floor(world.completeAt);
  ctx.fillText(`Score ${scoreOf(world)}  ·  ${world.clicks} clicks  ·  ${seconds} seconds  ·  all three tasks done`, 640, 296);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('— Press R to keep the light another night —', 640, 336);
  ctx.textAlign = 'left';
}

export function render(ctx, world, screen, time, muted = false) {
  // Sky.
  const sky = ctx.createLinearGradient(0, TOPBAR.h, 0, 400);
  sky.addColorStop(0, '#0b1030');
  sky.addColorStop(0.55, '#27355e');
  sky.addColorStop(1, '#7a5a6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, TOPBAR.h, VIEW.width, 512 - TOPBAR.h);
  drawStars(ctx, world, time);
  drawMoon(ctx);
  drawClouds(ctx, world);
  drawSea(ctx, world, time);
  drawCliff(ctx, world);
  drawLighthouse(ctx, world, time);
  drawCottage(ctx, world);
  drawChest(ctx, world);
  drawBarrel(ctx);
  drawTelescope(ctx, time);
  drawKeeper(ctx, world, time);
  drawGull(ctx, world, time);
  if (screen === SCREEN_PLAY || screen === SCREEN_COMPLETE) drawHotspotMarkers(ctx, world, time);
  drawObjectives(ctx, world);
  drawTopBar(ctx, world, muted);
  drawDialogue(ctx, world);
  drawInventory(ctx, world);
  if (screen === SCREEN_TITLE) drawTitleOverlay(ctx, world);
  if (screen === SCREEN_COMPLETE) drawCompleteOverlay(ctx, world);
}
