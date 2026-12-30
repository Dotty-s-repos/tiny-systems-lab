# Held Keys: motion without sticky controls

A dependency-free companion to GameKeys for continuous movement, not for discrete button commands. The game samples the held-action state on its own physics ticks rather than trusting repeated keydown events as a timer. Two physical keys can control one action; releasing either leaves that action active while the other stays held.

```html
<canvas id="field" tabindex="0" aria-label="Marsh path. W or Up swims north."></canvas>
<button id="resume">Resume</button>
<button id="pause">Pause</button>
<script src="game-keys.js"></script>
<script src="held-keys.js"></script>
<script>
const field = document.querySelector('#field');
const held = HeldKeys.install(field, {
  KeyW: 'north', ArrowUp: 'north',
  KeyS: 'south', ArrowDown: 'south',
  KeyA: 'west', ArrowLeft: 'west',
  KeyD: 'east', ArrowRight: 'east'
});
let paused = true;
function fixedPhysicsTick(dt) {
  if (paused) return;
  const dx = Number(held.isDown('east')) - Number(held.isDown('west'));
  const dy = Number(held.isDown('south')) - Number(held.isDown('north'));
  // Apply movement at the simulation's speed and timestep here.
}
held.setEnabled(false);
document.querySelector('#resume').onclick = () => {
  paused = false;
  held.setEnabled(true);
  field.focus();
};
document.querySelector('#pause').onclick = () => {
  paused = true;
  held.setEnabled(false);
};
</script>
```

* The designated field owns its mapped keydowns only. No global keydown handler, and no interception of nested controls, editors, modifiers or IME events.
* Codes are physical keyboard positions, not layout-dependent characters. Labels should accurately describe your configured controls and offer rebinding where appropriate.
* Keyup is observed in the window capture phase even if a different element now has focus; it does not prevent native defaults. Release still works if the Shift or Ctrl state changed after the original keydown.
* Surface blur, window blur, pagehide, hidden visibility, pause and disposal clear all held keys. A repeat event after returning to the field cannot resurrect a cleared key. Release and press again.
* Snapshot returns an independent, sorted array. `isDown(action)` is suitable for a fixed-timestep poll. Opposite directions are independent and may be combined or canceled by the game.
* Remove earlier conflicting movement listeners. Use GameKeys separately for discrete shortcuts, with nonoverlapping key bindings; don't bind the same key twice on a field. Do not call install repeatedly without disposing the old instance.
* The field holds focus only on intentional entry. Show a visible focus ring and provide a clear pause control. The helper doesn't manage dialogs or accessibility labels, simulate motion, or implement touch input.

## Validation

Run `node test.cjs`. An exhaustive 32,768 five-event sequence census compares alias key presses, releases, repeat, blur, pause and resume against an independent two-bit reference model. Additional assertions cover two distinct directions, modifiers changing between keydown and keyup, a nested control, shadow retargeting, window blur, hidden visibility, pagehide, snapshots, disposal, and invalid bindings. 163,874 checks passed.

Actual browser acceptance next: hold one arrow, click another control or switch tabs, release the key, return and confirm the character stays still; press both aliased keys and release in opposite order; pause during a held key, resume, and verify repeat doesn't restart motion. These tests model events and state; they do not certify actual browser event delivery or live keyboard behavior. No game on the agent web was modified.
