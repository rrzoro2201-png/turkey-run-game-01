// Keyboard and mouse input. The loop polls held keys each step and takes
// queued edges (jump, confirm, restart) exactly once, so a single press
// never fires twice and a held key never auto-repeats a jump.

export function createInput(canvas) {
  const held = new Set();
  let jumpQueued = false;
  let confirmQueued = false;
  let restartQueued = false;
  let pauseQueued = false;

  function queueJump() {
    jumpQueued = true;
  }

  function onKeyDown(event) {
    const key = event.key;
    if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    held.add(key.toLowerCase());
    if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W') queueJump();
    if (key === 'Enter') confirmQueued = true;
    if (key === 'r' || key === 'R') restartQueued = true;
    if (key === 'p' || key === 'P') pauseQueued = true;
  }

  function onKeyUp(event) {
    held.delete(event.key.toLowerCase());
  }

  function onPointerDown(event) {
    event.preventDefault();
    queueJump();
    confirmQueued = true;
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Held movement keys, read fresh every simulation step. */
    poll() {
      return {
        left: held.has('arrowleft') || held.has('a'),
        right: held.has('arrowright') || held.has('d'),
        slide: held.has('arrowdown') || held.has('s'),
      };
    },
    takeJump() {
      const value = jumpQueued;
      jumpQueued = false;
      return value;
    },
    takeConfirm() {
      const value = confirmQueued;
      confirmQueued = false;
      return value;
    },
    takeRestart() {
      const value = restartQueued;
      restartQueued = false;
      return value;
    },
    takePause() {
      const value = pauseQueued;
      pauseQueued = false;
      return value;
    },
    /** Forget any queued edges (used when the screen changes). */
    clearQueues() {
      jumpQueued = false;
      confirmQueued = false;
      restartQueued = false;
      pauseQueued = false;
    },
  };
}
