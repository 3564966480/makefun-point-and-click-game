// The Last Light — keyboard + mouse input. The mouse does the pointing and
// clicking; the keyboard selects inventory (1-3), tabs through the hotspots,
// confirms with Enter, restarts with R and mutes with M.
export function createInput() {
  const keys = new Set();
  const input = { paused: false, restart: false, mute: false, labels: false };
  // Queues, not single slots: two quick presses between frames must both land.
  const clicks = [];
  let move = null;
  let confirms = 0;
  let numberKey = null;
  let tabs = 0;

  return {
    input,
    attach(canvas, toCanvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (e.repeat) return;
        keys.add(e.key);
        if (e.key === 'r' || e.key === 'R') input.restart = true;
        if (e.key === 'm' || e.key === 'M') input.mute = true;
        if (e.key === 'h' || e.key === 'H') input.labels = true;
        if (e.key === 'Tab') {
          e.preventDefault();
          tabs += 1;
        }
        if (e.key === 'Enter' || e.key === ' ') confirms += 1;
        if (['1', '2', '3'].includes(e.key)) numberKey = Number(e.key);
      });
      window.addEventListener('keyup', (e) => {
        keys.delete(e.key);
      });
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        clicks.push(toCanvas(e.clientX - rect.left, e.clientY - rect.top));
      });
      canvas.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        move = toCanvas(e.clientX - rect.left, e.clientY - rect.top);
      });
      canvas.addEventListener('pointerleave', () => {
        move = null;
      });
      return {
        consumeClick() {
          return clicks.shift() ?? null;
        },
        consumeMove() {
          const m = move;
          move = null;
          return m;
        },
        consumeConfirm() {
          const c = confirms;
          confirms = 0;
          return c;
        },
        consumeNumber() {
          const n = numberKey;
          numberKey = null;
          return n;
        },
        consumeTab() {
          const t = tabs;
          tabs = 0;
          return t;
        },
      };
    },
  };
}
