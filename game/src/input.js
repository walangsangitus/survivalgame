// Wilderness Survival - input handling (authored by the agent).
// Keyboard: arrow keys / WASD move, Space interacts / crafts, 1-4 quick slots.

export const Input = {
  keys: new Set(),
  justPressed: new Set(),
  justReleased: new Set(),
  interact: false,
  craft: false,
  slot: null,
  tutorialToggle: false,
  lastKeyDown: null,
  lastKeyUp: null,

  start(canvas) {
    const down = (e) => {
      const k = e.key;
      this.lastKeyDown = k;
      if (!this.keys.has(k)) this.justPressed.add(k);
      this.keys.add(k);
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' ','e','E','Shift','t'].includes(k)) e.preventDefault();
    };
    const up = (e) => {
      const k = e.key;
      this.lastKeyUp = k;
      this.keys.delete(k);
      this.justReleased.add(k);
    };
    this._downHandler = down;
    this._upHandler = up;
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    canvas.addEventListener('keydown', down);
    canvas.addEventListener('keyup', up);
    canvas.tabIndex = 0;
    canvas.focus();
  },

  tick() {
    // Snapshot pending edges SEBELUM dibersihkan: satu frame, satu konsumsi.
    const pressedSnapshot = new Set(this.justPressed);

    // Clear pending edges untuk frame berikutnya; held state di `keys` dipertahankan.
    this.justPressed.clear();
    this.justReleased.clear();

    this.interact = false;
    this.craft = false;
    this.slot = null;
    this.tutorialToggle = false;

    const interactKeys = new Set([' ', 'Enter', 'e', 'E']);
    const craftKeys = new Set(['c', 'C']);
    const slotKeys = new Set(['1','2','3','4']);
    const tutorialKeys = new Set(['t', 'T']);

    // Konsumsi dari snapshot, bukan dari set yang sudah dikosongkan.
    for (const k of pressedSnapshot) {
      if (interactKeys.has(k)) this.interact = true;
      if (craftKeys.has(k)) this.craft = true;
      if (slotKeys.has(k)) this.slot = Number(k);
      if (tutorialKeys.has(k)) this.tutorialToggle = true;
    }
  },

  dx() {
    let x = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D')) x += 1;
    return x;
  },

  dy() {
    let y = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('w') || this.keys.has('W')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s') || this.keys.has('S')) y += 1;
    return y;
  },
};
