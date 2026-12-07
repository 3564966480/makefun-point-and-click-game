// The Last Light — tuning constants. All distances in canvas pixels (1280x720),
// all times in seconds. The scene is one painted view: a lighthouse on a cliff
// at dusk, the keeper's cottage, the sea behind, and the UI bars top and bottom.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const SEED = 20261206;

// Layout bands.
export const TOPBAR = { x: 0, y: 0, w: 1280, h: 44 };
export const SCENE = { x: 0, y: 44, w: 1280, h: 512 };
export const DIALOGUE = { x: 24, y: 560, w: 1232, h: 76 };
export const INVENTORY = { x: 0, y: 640, w: 1280, h: 80 };

// Hotspots: id, label, rect in canvas pixels, and whether it drives the puzzle.
// The three puzzle hotspots are lamp, door and chest; the rest answer with
// dialogue, so every click in the scene does something.
export const HOTSPOTS = [
  { id: 'lamp', label: 'Lamp room', x: 388, y: 92, w: 90, h: 78, puzzle: true },
  { id: 'door', label: 'Lamp-room door', x: 388, y: 448, w: 66, h: 92, puzzle: true },
  { id: 'chest', label: 'Old chest', x: 772, y: 494, w: 88, h: 48, puzzle: true },
  { id: 'barrel', label: 'Oil barrel', x: 1118, y: 476, w: 58, h: 64, puzzle: false },
  { id: 'keeper', label: 'Mara, the keeper', x: 538, y: 426, w: 58, h: 114, puzzle: false },
  { id: 'telescope', label: 'Telescope', x: 116, y: 460, w: 70, h: 80, puzzle: false },
  { id: 'gull', label: 'Seagull', x: 944, y: 396, w: 44, h: 28, puzzle: false },
  { id: 'window', label: 'Cottage window', x: 872, y: 460, w: 58, h: 46, puzzle: false },
];

// Items the keeper carries. She starts with the oil can and her note, so the
// inventory strip shows two objects from the first frame; the brass key joins
// them once the chest is opened.
export const ITEMS = {
  oil: { id: 'oil', name: 'Oil Can', hint: 'Lamp oil, half full.' },
  note: { id: 'note', name: "Keeper's Note", hint: 'A note in Old Tomas’s hand.' },
  key: { id: 'key', name: 'Brass Key', hint: 'Cold as sea air.' },
};

// The night's objective, shown as a checklist that fills in as the puzzle moves.
export const OBJECTIVES = [
  { id: 'key', text: 'Find the brass key' },
  { id: 'door', text: 'Unlock the lamp-room door' },
  { id: 'lamp', text: 'Oil the lamp and light it' },
];

export const INTRO = {
  speaker: 'Mara',
  text: 'The lamp has gone dark, and three ships are due before dawn. Oil before dark — the key is in the chest, if Tomas’s note is to be believed.',
};

export const NOTE_TEXT = '“Oil before dark. Key in the chest. Mind the gull. — Old Tomas”';

export const KEEPER_LINES = [
  'Twenty years on this rock, and the dark still finds a way in.',
  'My father kept this light. His father before him. It does not go out on my watch.',
  'If the lamp stays dark, those ships will find the rocks instead of the harbour.',
  'One thing at a time. Key, door, oil, flame. That is the whole night.',
];

export const SCORE = { base: 1000, perClick: 10, perSecond: 2, floor: 100 };
