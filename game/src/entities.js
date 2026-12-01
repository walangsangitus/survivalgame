// Wilderness Survival - entities/crafting glue (authored by the agent).
// Handles crafting input, equipment selection, and entity list setup.

export function initEntities(ctx) {
  // wire crafting via input.craft (checked in main loop)
}

export function handleCraft() {
  if (!Input.craft) return;
  // quick craft: if player is holding no tool and has resources, offer torch then spear
  if (Player.selected === 'none') {
    if (Crafting.canCraft('torch')) { Crafting.craft('torch'); Player.selected = 'torch'; return; }
    if (Crafting.canCraft('spear')) { Crafting.craft('spear'); Player.selected = 'spear'; return; }
    addMessage('Not enough resources to craft.');
    return;
  }
  // toggle off
  if (Player.selected === 'torch' && Resources.torch > 0) { Player.selected = 'none'; addMessage('Torch put away.'); return; }
  if (Player.selected === 'spear' && Resources.spear > 0) { Player.selected = 'none'; addMessage('Spear put away.'); return; }
}

export function handleInteract() {
  // interact handled in world.js gather loop; this is a hook for future use
}
