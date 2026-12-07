// The Last Light — live game loop. Serves the page and, via ?shot=, the
// screenshot scenes the kit's shots.json asks for (real play, driven by the
// same clicks a player makes).
import { INVENTORY, STEP, VIEW } from './config.js';
import {
  activateFocused, clickHotspot, clickInventory, createWorld, focusNext,
  hotspotAt, stepWorld,
  EVENT_COMPLETE, EVENT_GULL, EVENT_LIGHT, EVENT_OIL, EVENT_PICKUP,
  EVENT_TALK, EVENT_UNLOCK,
} from './world.js';
import { render, SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261206');
const shotName = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = createWorld(seed);
let screen = SCREEN_TITLE;
let acc = 0;
let last = performance.now();
let muted = false;
const audio = createAudio();

function soundFor(event) {
  if (event & EVENT_PICKUP) audio.pickup();
  else if (event & EVENT_UNLOCK) audio.unlockSound();
  else if (event & EVENT_OIL) audio.pour();
  else if (event & EVENT_LIGHT) audio.light();
  else if (event & EVENT_GULL) audio.gull();
  else if (event & EVENT_TALK) audio.talk();
  else if (event) audio.click();
}

// Screenshot mode: stage the named scene from real play, draw once at a fixed
// time, and mark the page ready so a headless browser can capture it. The end
// scene renders a touch later, so the beam has turned to sweep the sea.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  const shotTime = shotName === 'end' ? 2.0 : 0;
  render(ctx, world, screen, shotTime, false);
  document.title = `The Last Light — ${shotName}`;
  document.body.dataset.shotReady = 'true';
  status.textContent = `The Last Light screenshot scene ${shotName}: ${world.inventory.length} objects in the inventory, lamp ${world.lampLit ? 'lit' : 'dark'}.`;
} else {
  const { input, attach } = createInput();
  const pump = attach(canvas, (px, py) => {
    const scaleX = canvas.getBoundingClientRect().width / VIEW.width;
    const scaleY = canvas.getBoundingClientRect().height / VIEW.height;
    return { x: px / scaleX, y: py / scaleY };
  });

  function playEvent(event) {
    if (event & EVENT_COMPLETE) screen = SCREEN_COMPLETE;
    soundFor(event);
  }

  function handlePoint(x, y) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      audio.click();
      return;
    }
    if (screen === SCREEN_COMPLETE) return;
    // Inventory strip first: a click on a slot selects or reads that object.
    if (y >= INVENTORY.y) {
      for (let i = 0; i < world.inventory.length; i += 1) {
        const sx = 220 + i * 92;
        if (x >= sx && x <= sx + 64 && y >= INVENTORY.y + 8 && y <= INVENTORY.y + 72) {
          playEvent(clickInventory(world, i));
          return;
        }
      }
      return;
    }
    const hot = hotspotAt(world, x, y);
    if (hot) playEvent(clickHotspot(world, hot.id));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let clicked;
    while ((clicked = pump.consumeClick()) !== null) handlePoint(clicked.x, clicked.y);
    const moved = pump.consumeMove();
    if (moved) {
      const hot = hotspotAt(world, moved.x, moved.y);
      world.hover = hot ? hot.id : null;
      canvas.style.cursor = hot || (moved.y >= INVENTORY.y) ? 'pointer' : 'default';
    }
    const tabs = pump.consumeTab();
    for (let i = 0; i < tabs && screen === SCREEN_PLAY; i += 1) focusNext(world);
    const confirms = pump.consumeConfirm();
    for (let i = 0; i < confirms; i += 1) {
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        audio.unlock();
        audio.click();
      } else if (screen === SCREEN_PLAY) {
        playEvent(activateFocused(world));
      }
    }
    const num = pump.consumeNumber();
    if (num !== null && screen === SCREEN_PLAY && num >= 1 && num <= world.inventory.length) {
      playEvent(clickInventory(world, num - 1));
    }
    if (input.restart) {
      input.restart = false;
      const fresh = createWorld(seed);
      Object.assign(world, fresh);
      screen = SCREEN_PLAY;
    }
    if (input.mute) {
      input.mute = false;
      muted = audio.toggleMute();
    }
    if (input.labels) {
      input.labels = false;
      world.showLabels = !world.showLabels;
    }
    if (screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        stepWorld(world, STEP);
      }
      status.textContent = `The Last Light: ${world.dialogue.speaker}: ${world.dialogue.text} Inventory: ${world.inventory.join(', ')}.`;
    }
    render(ctx, world, screen, now / 1000, muted);
  }
  requestAnimationFrame(frame);
}

// A small handle for play-testing in a headless browser: the world, the screen
// and the same calls a click makes, so a test can drive the real game.
window.__lastLight = {
  world,
  get screen() {
    return screen;
  },
  clickHotspot: (id) => playEventRef(clickHotspot(world, id)),
  clickInventory: (i) => playEventRef(clickInventory(world, i)),
  restart() {
    const fresh = createWorld(seed);
    Object.assign(world, fresh);
    screen = SCREEN_PLAY;
  },
};
function playEventRef(event) {
  if (event & EVENT_COMPLETE) screen = SCREEN_COMPLETE;
  soundFor(event);
  return event;
}
