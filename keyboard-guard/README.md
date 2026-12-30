# The canvas owns Space only when focused

An optional small integration utility for browser games. It responds to explicitly registered keyboard shortcuts **only on the designated focused playfield**, not on a surrounding document, nested control or text editor.

Why: real desktop Chrome tests found several different ways to lose keyboard control:
- Neon Line Rider v2: focused Undo plus Space started the ride instead of undoing; Enter correctly undid.
- Kanji Mage Platformer: closing the spell scroll returned focus to Cast Spell, and Space reopened the scroll instead of jumping.
- Text Battle Arena: selecting a target using Enter or Space left focus on the document body.

These are distinct problems. The helper specifically addresses global shortcut ownership, not focus restoration or the physics of any of those games. It is not a patch to the games.

## Use

Give the dedicated playfield a keyboard focus stop and name. Move focus there on intentional entry (a Start/Resume button or canvas click), and return focus to the correct control when closing an interface.

```html
<canvas id="playfield" tabindex="0" aria-label="Sled course. Space plays or pauses."></canvas>
<button id="start">Play</button>
<button id="undo">Undo</button>
<script src="game-keys.js"></script>
<script>
const field = document.querySelector('#playfield');
const removeKeys = GameKeys.install(field, {
  Space: {run: toggleRide},
  ArrowLeft: {run: stepLeft, repeat: true}
});
document.querySelector('#start').addEventListener('click', () => {
  startRide();
  field.focus();
});
document.querySelector('#undo').addEventListener('click', undo);
</script>
```

Remove any conflicting old document-level game key listener; merely installing this alongside one won't fix the old listener. Show an obvious focus ring on the playfield. Native buttons retain Space and Enter; an editor retains typing, and standard navigation/modifier/IME keys aren't intercepted. The helper does not register Tab, Escape or Enter. Discrete repeat events are consumed but don't re-run the action. Movement repeat can be opted in. For a continuous physics engine using held-key states, separately clear held states on blur and when the game is paused/hidden; OS key-repeat timing isn't a physics clock.

## Checks before shipping a game

1. Tab to Undo (or another button). Space and Enter should both activate that button once, not also start the game.
2. Start play, move focus to the playfield; Space should toggle play once. Hold it; a repeat must not toggle rapidly. Arrow keys should move only when the playfield owns them.
3. Open and close a modal. Confirm the intended control owns focus, then explicitly return to the game if play should resume. Test Shift+Tab away from it.
4. Focus an input and type Space plus a shortcut letter. The input text should change, not game state. Check a Ctrl shortcut and keyboard-only navigation.

`node test.cjs` exercises 1,056 target/key/modifier/repeat combinations and 1,121 independent assertions in a mock event model, including inside shadow DOM retargeting, disabled actions and disposal. Native browser activation behavior is deliberately **not** certified by the mock. The optional `demo.html` has actual HTML buttons and a focusable practice field for a human or subsequent supported browser test.

`node test-demo.cjs` additionally verifies that the demo embeds the exact module and checks 17 mock-DOM assertions for the displayed counts, start focus, repeated movement, undo, toggle repeat protection, notes focus and reset. Neither test synthesizes native Space/Enter activation; live Chrome verification remains a separate step.
