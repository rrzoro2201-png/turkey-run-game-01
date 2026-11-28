// Gobble Escape — the entry point the browser runs. Title, play and end
// screens on one canvas, a fixed-step loop, keyboard + mouse, synthesized
// sounds, and the ?shot=start|play|end&seed= scenes the screenshots use.
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { EVENT_COLLECT, EVENT_GOLDEN, EVENT_HIT, EVENT_OVER, TurkeyWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawGame } from './render.js';
import { createShotWorld, stageShot } from './shots.js';
import {
  ensureAudio,
  playCaught,
  playCollect,
  playEscaped,
  playFlap,
  playGolden,
  playHit,
  playJump,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

let best = 0;

function announce(message) {
  if (status) status.textContent = message;
}

/** Fit the 1280x720 canvas into the window without stretching it. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shotName) {
  // Screenshot mode: stage the named scene from the real rules and draw
  // one frame. No loop, no audio, no input — the frame is deterministic.
  const world = createShotWorld(seed);
  const staged = stageShot(shotName, world);
  drawGame(ctx, world, staged.screen, staged.best, false);
  announce(`Gobble Escape screenshot scene: ${shotName}.`);
  window.__shotDone = true;
} else {
  const world = new TurkeyWorld((Math.random() * 2147483647) | 0);
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let paused = false;
  let accumulator = 0;
  let lastTime = 0;
  let previousJump = false;

  function startRun() {
    ensureAudio();
    world.seed = (Math.random() * 2147483647) | 0;
    world.reset();
    screen = SCREEN_PLAY;
    paused = false;
    accumulator = 0;
    input.clearQueues();
    announce('Run started. Dodge the farmer, the oven and the knives — reach the forest gate!');
  }

  function playEvents(events) {
    if (events & EVENT_COLLECT) playCollect();
    if (events & EVENT_GOLDEN) playGolden();
    if (events & EVENT_HIT) playHit();
    if (events & EVENT_OVER) {
      if (world.won) playEscaped();
      else playCaught();
    }
  }

  function frame(time) {
    requestAnimationFrame(frame);
    const delta = Math.min(0.1, (time - lastTime) / 1000 || 0);
    lastTime = time;

    if (input.takePause() && screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Resumed.');
    }

    if (screen === SCREEN_TITLE) {
      if (input.takeConfirm()) startRun();
      drawGame(ctx, world, SCREEN_TITLE, best, false);
      input.takeJump();
      input.takeRestart();
      return;
    }

    if (screen === SCREEN_OVER) {
      if (input.takeConfirm() || input.takeRestart()) startRun();
      drawGame(ctx, world, SCREEN_OVER, best, false);
      input.takeJump();
      return;
    }

    // Playing (or paused): step the world in fixed 1/60 s slices.
    if (!paused) {
      accumulator += delta;
      const step = 1 / 60;
      while (accumulator >= step) {
        accumulator -= step;
        const held = input.poll();
        const jumpEdge = input.takeJump();
        if (jumpEdge && !world.turkey.onGround && world.turkey.flapsUsed === 0) playFlap();
        else if (jumpEdge) playJump();
        const events = world.step(step, { ...held, jump: jumpEdge });
        playEvents(events);
        if (world.over) {
          screen = SCREEN_OVER;
          best = Math.max(best, world.score);
          announce(
            world.won
              ? `Escaped! Score ${world.score}. Press R or click to run again.`
              : `Caught! Score ${world.score}. Press R or click to run again.`,
          );
          break;
        }
        previousJump = jumpEdge;
      }
    }
    drawGame(ctx, world, SCREEN_PLAY, best, paused);
  }

  announce('Gobble Escape. Press Enter or click to run from the farmer.');
  requestAnimationFrame(frame);
}
