// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { EVENT_OVER, TurkeyWorld } from './world.js';
import { GROUND_Y, TURKEY } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const STEP = 1 / 60;

/** The autopilot's jump: the nearest solid obstacle ahead, if any. */
function nearestHazard(world) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const obstacle of world.obstacles) {
    if (obstacle.kind === 'puddle' || obstacle.hit) continue;
    const distance = obstacle.x - (TURKEY.x + TURKEY.width);
    if (distance >= -20 && distance < nearestDistance) {
      nearestDistance = distance;
      nearest = obstacle;
    }
  }
  return { obstacle: nearest, distance: nearestDistance };
}

function nearestKnife(world) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const knife of world.knives) {
    // The knife flies in from the farmer on the left, so the distance is
    // how far it still has to fly to reach the turkey's left edge.
    const distance = TURKEY.x - knife.x;
    if (distance > -40 && distance < nearestDistance) {
      nearestDistance = distance;
      nearest = knife;
    }
  }
  return { knife: nearest, distance: nearestDistance };
}

/**
 * Steer one step. A sharp pilot jumps early, slides under close knives
 * and sprints; a careless one reacts late, never slides and never flaps,
 * so it is caught once the hazards speed up — as a hurried player is.
 */
function autopilot(world, sharp) {
  const input = { left: false, right: sharp, slide: false, jump: false };
  const turkey = world.turkey;
  const { distance } = nearestHazard(world);
  const { distance: knifeDistance } = nearestKnife(world);
  const knifeNear = knifeDistance < 260;
  // A knife close by means slide, not jump — unless the obstacle is so
  // close that jumping is the only way over it.
  if (sharp && turkey.onGround && knifeNear) input.slide = true;
  const jumpAt = sharp ? 240 : 85;
  if (turkey.onGround && distance < jumpAt && (!knifeNear || distance < 110)) input.jump = true;
  if (sharp && !turkey.onGround && turkey.flapsUsed === 0 && distance < 60 && distance > 0) input.jump = true;
  return input;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { left: false, right: true, slide: false, jump: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const sharp = name !== 'end';
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world, sharp)) & EVENT_OVER) break;
  }
  const over = world.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}

export function createShotWorld(seed) {
  return new TurkeyWorld(seed);
}

export { GROUND_Y };
