// The screenshot scenes behind ?shot=start|play|mid|end. Each one plays the real
// rules forward from a fresh world, by calling the same clickHotspot() a player
// calls, so every frame is what real play looks like and the same seed always
// gives the same frame. Times and click counts are fixed per scene, so the
// complete screen's score never wobbles between runs.
import { SEED } from './config.js';
import { clickHotspot, clickInventory } from './world.js';
import { SCREEN_COMPLETE, SCREEN_PLAY } from './render.js';

/**
 * Set `world` to the named scene (start, play, mid or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    // The key, found: the chest stands open, the brass key is in the strip,
    // and Mara is talking about the door.
    clickHotspot(world, 'chest');
    world.time = 42;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'mid') {
    // Door unlocked, lamp oiled, oil can selected: one click from the light.
    clickHotspot(world, 'chest');
    clickHotspot(world, 'door');
    clickHotspot(world, 'lamp');
    world.selected = 'oil';
    world.time = 118;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The whole chain, played through: key, door, oil, match. The beam turns
    // over the sea and the complete banner shows a fixed score.
    clickHotspot(world, 'chest');
    clickHotspot(world, 'door');
    clickHotspot(world, 'lamp');
    clickHotspot(world, 'lamp');
    world.time = 143;
    world.completeAt = 143;
    // The note, read along the way, sits in the dialogue log, not on screen.
    clickInventory(world, 1);
    world.dialogue = {
      speaker: 'Mara',
      text: 'You strike the match. Light floods the lamp room — and out to sea, the beam turns, and three ships turn for home.',
    };
    return { screen: SCREEN_COMPLETE };
  }
  // start: the opening frame — dusk, the keeper, the dark lamp, two objects
  // in the strip, and the night's first line.
  world.time = 0;
  return { screen: SCREEN_PLAY };
}

export { SEED };
