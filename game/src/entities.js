// Wilderness Survival - entities/crafting glue (authored by the agent).
// Handles crafting input, equipment selection, and entity list setup.

import { Hotbar, Crafting, Player, addMessage } from './world.js';

export function initEntities(ctx) {
  // wire crafting via input.craft (checked in main loop)
}

export function handleCraft(input) {
  if (!input.craft) return;
  // craft the item bound to the selected hotbar slot if it is an item recipe
  const held = Hotbar.get(Hotbar.selected);
  if (!held) {
    // no hotbar selection: quick-craft into an empty slot
    const empty = Hotbar.items.findIndex((x) => x === null);
    if (empty === -1) { addMessage('Inventory penuh, kosongkan slot hotbar.'); return; }
    // prioritize build items (key progression), then tools
    if (Crafting.canCraft('campfire')) { Crafting.craft('campfire'); return; }
    if (Crafting.canCraft('storage')) { Crafting.craft('storage'); return; }
    if (Crafting.canCraft('workbench')) { Crafting.craft('workbench'); return; }
    if (Crafting.canCraft('lamp')) { Crafting.craft('lamp'); return; }
    if (Crafting.canCraft('torch')) { Crafting.craft('torch'); return; }
    if (Crafting.canCraft('spear')) { Crafting.craft('spear'); return; }
    addMessage('Bahan tidak cukup untuk craft.');
    return;
  }
  if (held === 'torch' || held === 'spear') {
    // already in hotbar: equip/unequip
    if (Player.selectedTool === held) { Player.selectedTool = null; addMessage(`Ditempatkan: ${held}.`); return; }
    Player.selectedTool = held;
    addMessage(`Dipesan: ${held === 'torch' ? 'Torch' : 'Spear'}.`);
    return;
  }
  if (held.startsWith('build:')) {
    // building: equip placement mode
    addMessage(`Mode pasang ${held.slice(6)}. Tekan E di lokasi target.`);
    return;
  }
  // generic item craft attempt
  const recipe = Crafting.recipes.find((r) => r.gives[held]);
  if (recipe && Crafting.canCraft(recipe.id)) {
    Crafting.craft(recipe.id);
  } else {
    addMessage('Tidak bisa craft item ini.');
  }
}
