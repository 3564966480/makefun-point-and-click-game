// The Last Light — world state and puzzle logic. Pure logic, no DOM: the same
// clickHotspot() drives the live game and the screenshot staging, so a staged
// frame is a frame of real play, not a mock-up.
import { HOTSPOTS, INTRO, ITEMS, KEEPER_LINES, NOTE_TEXT, OBJECTIVES, SCORE, SEED } from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_OIL = 4;
export const EVENT_LIGHT = 8;
export const EVENT_COMPLETE = 16;
export const EVENT_GULL = 32;
export const EVENT_TALK = 64;
export const EVENT_INFO = 128;

export function createWorld(seed = SEED) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: range(rng, 8, 1272),
      y: range(rng, 50, 300),
      r: range(rng, 0.5, 1.8),
      tw: range(rng, 0, Math.PI * 2),
    });
  }
  const clouds = [];
  for (let i = 0; i < 5; i += 1) {
    clouds.push({
      x: range(rng, 0, 1280),
      y: range(rng, 60, 220),
      w: range(rng, 140, 260),
      h: range(rng, 18, 34),
      speed: range(rng, 2, 6),
    });
  }
  // Speckles baked into the cliff and rocks, so the paint stays put.
  const speckles = [];
  for (let i = 0; i < 260; i += 1) {
    speckles.push({
      x: range(rng, 0, 1280),
      y: range(rng, 500, 556),
      r: range(rng, 0.6, 2.4),
      shade: rng(),
    });
  }
  // Three distant ships, riding dark water, waiting on the light.
  const ships = [
    { x: 180, y: 402, s: 1.0, bob: 0.0 },
    { x: 640, y: 414, s: 0.8, bob: 2.1 },
    { x: 1000, y: 396, s: 1.15, bob: 4.2 },
  ];
  return {
    seed,
    time: 0,
    stars,
    clouds,
    speckles,
    ships,
    keyFound: false,
    doorUnlocked: false,
    lampOiled: false,
    lampLit: false,
    complete: false,
    completeAt: 0,
    gullGone: false,
    gullTimer: 0,
    clicks: 0,
    keeperLine: 0,
    inventory: [ITEMS.oil.id, ITEMS.note.id],
    selected: null,
    dialogue: { speaker: INTRO.speaker, text: INTRO.text },
    log: [INTRO.text],
    hover: null,
    focusIndex: -1,
    showLabels: true,
  };
}

export function hasItem(world, id) {
  return world.inventory.includes(id);
}

export function objectiveStates(world) {
  return OBJECTIVES.map((o) => ({
    ...o,
    done: o.id === 'key' ? world.keyFound : o.id === 'door' ? world.doorUnlocked : world.lampLit,
  }));
}

export function objectivesDone(world) {
  return objectiveStates(world).filter((o) => o.done).length;
}

export function scoreOf(world) {
  if (!world.complete) return 0;
  const seconds = Math.floor(world.completeAt);
  return Math.max(SCORE.floor, SCORE.base - world.clicks * SCORE.perClick - seconds * SCORE.perSecond);
}

export function hintFor(world) {
  if (!world.keyFound) return 'Something small and brass is hidden nearby.';
  if (!world.doorUnlocked) return 'The brass key should fit the lamp-room door.';
  if (!world.lampOiled) return 'The lamp is dry. The oil can is in your hand.';
  if (!world.lampLit) return 'The wick is oiled. Strike the match — click the lamp.';
  return 'The light is back.';
}

function say(world, speaker, text) {
  world.dialogue = { speaker, text };
  world.log.push(text);
  if (world.log.length > 6) world.log.shift();
}

// What a click on a hotspot does. Returns an event bitmask for sound and for
// the screenshot staging, which plays the same calls a player makes.
export function clickHotspot(world, id) {
  world.clicks += 1;
  const selected = world.selected;
  switch (id) {
    case 'chest': {
      if (!world.keyFound) {
        world.keyFound = true;
        world.inventory.push(ITEMS.key.id);
        say(world, 'Mara', 'Inside, wrapped in oilcloth: a brass key, cold as sea air. The lamp-room door, then.');
        return EVENT_PICKUP;
      }
      say(world, 'Mara', 'The chest is empty now, save for old rope and the smell of tar.');
      return EVENT_INFO;
    }
    case 'door': {
      if (!world.keyFound) {
        say(world, 'Mara', 'Locked fast. The key must be somewhere close — Tomas never carried it far.');
        return EVENT_INFO;
      }
      if (!world.doorUnlocked) {
        world.doorUnlocked = true;
        say(world, 'Mara', 'The brass key turns. The door swings open — the stair winds up into the dark.');
        return EVENT_UNLOCK;
      }
      say(world, 'Mara', 'The door stands open. Up the stair, the lamp room waits.');
      return EVENT_INFO;
    }
    case 'lamp': {
      if (!world.doorUnlocked) {
        say(world, 'Mara', 'Too high to reach from here. I need to get inside first — the door is locked.');
        return EVENT_INFO;
      }
      if (selected && selected !== ITEMS.oil.id && !world.lampOiled) {
        say(world, 'Mara', 'That will not help the lamp. It needs oil, not that.');
        return EVENT_INFO;
      }
      if (!world.lampOiled) {
        world.lampOiled = true;
        say(world, 'Mara', 'You pour the oil slow, the way Tomas taught you. The wick drinks it in, dark and ready.');
        return EVENT_OIL;
      }
      if (!world.lampLit) {
        world.lampLit = true;
        world.complete = true;
        world.completeAt = world.time;
        say(world, 'Mara', 'You strike the match. Light floods the lamp room — and out to sea, the beam turns, and three ships turn for home.');
        return EVENT_LIGHT | EVENT_COMPLETE;
      }
      say(world, 'Mara', 'The lamp burns steady, turning its slow circle over the water.');
      return EVENT_INFO;
    }
    case 'barrel': {
      if (!world.keyFound) say(world, 'Mara', 'The barrel sloshes — plenty of oil. But the lamp-room door is locked, and the key is missing.');
      else if (!world.doorUnlocked) say(world, 'Mara', 'The barrel sloshes — plenty of oil. First, the door.');
      else say(world, 'Mara', 'The barrel sloshes — plenty of oil left for the next keeper, too.');
      return EVENT_INFO;
    }
    case 'keeper': {
      const line = KEEPER_LINES[world.keeperLine % KEEPER_LINES.length];
      world.keeperLine += 1;
      say(world, 'Mara', line);
      return EVENT_TALK;
    }
    case 'telescope': {
      say(world, 'Mara', 'Three ships out there, riding dark water, waiting on my light. I had better not keep them waiting.');
      return EVENT_TALK;
    }
    case 'gull': {
      if (!world.gullGone) {
        world.gullGone = true;
        world.gullTimer = 20;
        say(world, 'Mara', 'The gull scolds me and flaps off into the dark. Tomas always said it knew the weather before we did.');
        return EVENT_GULL;
      }
      say(world, 'Mara', 'Only the empty roof-ridge where the gull was sitting.');
      return EVENT_INFO;
    }
    case 'window': {
      say(world, 'Mara', 'Lamplight in the cottage window. Home, for what it is worth, until the lamp is lit.');
      return EVENT_INFO;
    }
    default:
      return EVENT_NONE;
  }
}

// A click on an inventory slot: select the item, or read the note aloud.
export function clickInventory(world, index) {
  const id = world.inventory[index];
  if (!id) return EVENT_NONE;
  world.clicks += 1;
  if (id === ITEMS.note.id) {
    say(world, 'Old Tomas', NOTE_TEXT);
    return EVENT_TALK;
  }
  world.selected = world.selected === id ? null : id;
  return EVENT_INFO;
}

// Keyboard: Tab cycles the hotspots, Enter uses the focused one.
export function focusNext(world) {
  world.focusIndex = (world.focusIndex + 1) % HOTSPOTS.length;
  const h = HOTSPOTS[world.focusIndex];
  world.hover = h.id;
  return h;
}

export function activateFocused(world) {
  if (world.focusIndex < 0) return EVENT_NONE;
  return clickHotspot(world, HOTSPOTS[world.focusIndex].id);
}

// One fixed step: drift the clouds, bob the ships, bring the gull home.
export function stepWorld(world, dt) {
  if (world.complete) {
    world.time += dt;
    return;
  }
  world.time += dt;
  for (const c of world.clouds) {
    c.x += c.speed * dt;
    if (c.x - c.w > 1280) c.x = -c.w;
  }
  if (world.gullGone) {
    world.gullTimer -= dt;
    if (world.gullTimer <= 0) world.gullGone = false;
  }
}

export function hotspotAt(world, x, y) {
  for (const h of HOTSPOTS) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
