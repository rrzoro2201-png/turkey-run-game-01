// Gobble Escape — the simulation. A turkey auto-runs right across the farm
// while the world scrolls left; the farmer closes in from behind, fences,
// hay bales, mud and the oven block the way, and the farmer throws carving
// knives. Steer with left/right (slow down or sprint), jump or flap over
// trouble, slide under knives, eat corn to pull ahead. Reach the forest
// gate at 1000 metres to escape; let the farmer touch you, or lose all
// three lives, and you are caught.
import { FARMER, GOAL_DISTANCE, GROUND_Y, METRES_PER_PIXEL, RUN, STAGES, TURKEY, VIEW } from './config.js';
import { between, makeRandom, pick } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_PUDDLE = 'puddle';
export const KIND_CORN = 'corn';
export const KIND_GOLDEN = 'golden';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_COLLECT = 4;
export const EVENT_GOLDEN = 8;
export const EVENT_STUMBLE = 16;

const OBSTACLE_KINDS = [KIND_FENCE, KIND_FENCE, KIND_HAY, KIND_HAY, KIND_PUDDLE, KIND_OVEN];

function obstacleSize(kind) {
  if (kind === KIND_FENCE) return { width: 46, height: 78 };
  if (kind === KIND_HAY) return { width: 92, height: 64 };
  if (kind === KIND_OVEN) return { width: 122, height: 112 };
  return { width: 132, height: 14 }; // puddle
}

function stageFor(distance) {
  for (let index = STAGES.length - 1; index >= 0; index -= 1) {
    if (distance >= STAGES[index].from) return STAGES[index];
  }
  return STAGES[0];
}

function overlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export class TurkeyWorld {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.random = makeRandom(this.seed);
    this.time = 0;
    this.distance = 0;
    this.bonus = 0;
    this.lives = RUN.lives;
    this.gap = FARMER.gapStart;
    this.speed = TURKEY.baseSpeed;
    this.slowTimer = 0;
    this.turkey = {
      y: GROUND_Y - TURKEY.height,
      vy: 0,
      onGround: true,
      flapsUsed: 0,
      sliding: false,
      slideTimer: 0,
      invulnerable: 0,
    };
    this.throwTimer = FARMER.throwEvery;
    this.obstacles = [];
    this.knives = [];
    this.corns = [];
    this.particles = [];
    this.nextObstacleAt = 60;
    this.nextCornAt = 35;
    this.hits = []; // what hurt the turkey, and when: { time, distance, kind, lives, gap }
    this.over = false;
    this.won = false;
    this.cause = '';
    this.shake = 0;
  }

  get score() {
    return Math.floor(this.distance) * 10 + this.bonus;
  }

  get stage() {
    return stageFor(this.distance);
  }

  get turkeyBox() {
    const height = this.turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
    return {
      x: TURKEY.x,
      y: this.turkey.sliding ? GROUND_Y - height : this.turkey.y,
      width: TURKEY.width,
      height,
    };
  }

  get farmerX() {
    return TURKEY.x - this.gap - FARMER.width;
  }

  spawnObstacle() {
    const stageIndex = STAGES.indexOf(this.stage);
    const kinds = stageIndex >= 2 ? OBSTACLE_KINDS : OBSTACLE_KINDS.slice(0, 5);
    const kind = pick(this.random, kinds);
    const size = obstacleSize(kind);
    this.obstacles.push({
      kind,
      x: VIEW.width + 90,
      y: GROUND_Y - size.height,
      width: size.width,
      height: size.height,
      hit: false,
      seed: this.random(),
    });
    this.nextObstacleAt = this.distance + between(this.random, 55, 115);
    // Sometimes a row of corn arcs over the new obstacle.
    if (this.random() < 0.55) {
      const top = kind === KIND_OVEN ? 420 : 460;
      for (let i = -1; i <= 1; i += 1) {
        this.corns.push({
          kind: this.random() < 0.12 ? KIND_GOLDEN : KIND_CORN,
          x: VIEW.width + 90 + i * 52,
          y: top + Math.abs(i) * 34,
          width: 34,
          height: 34,
          taken: false,
          bob: this.random() * Math.PI * 2,
        });
      }
    }
  }

  spawnCornLine() {
    for (let i = 0; i < 4; i += 1) {
      this.corns.push({
        kind: this.random() < 0.1 ? KIND_GOLDEN : KIND_CORN,
        x: VIEW.width + 90 + i * 56,
        y: GROUND_Y - 52,
        width: 34,
        height: 34,
        taken: false,
        bob: this.random() * Math.PI * 2,
      });
    }
    this.nextCornAt = this.distance + between(this.random, 45, 95);
  }

  throwKnife() {
    // A knife flies flat at head height: a standing turkey is hit, a
    // sliding turkey ducks under it, a jumping turkey clears it.
    this.knives.push({
      x: this.farmerX + FARMER.width - 10,
      y: 548,
      vx: 340,
      vy: 0,
      angle: 0,
      spin: 9,
    });
    const stageIndex = STAGES.indexOf(this.stage);
    this.throwTimer = FARMER.throwEvery * (stageIndex >= 2 ? 0.75 : 1);
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const power = speed * (0.4 + this.random() * 0.8);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - 120,
        life: 0.5 + this.random() * 0.4,
        age: 0,
        color,
        size: 3 + this.random() * 5,
      });
    }
  }

  stumble(obstacle) {
    obstacle.hit = true;
    this.lives -= 1;
    this.hits.push({ time: +this.time.toFixed(2), distance: Math.floor(this.distance), kind: obstacle.kind, lives: this.lives, gap: Math.round(this.gap) });
    this.turkey.invulnerable = RUN.invulnerableSeconds;
    this.gap = Math.max(FARMER.gapMin, this.gap - FARMER.stumbleCost);
    this.slowTimer = 0.9;
    this.shake = 0.35;
    const box = this.turkeyBox;
    this.burst(box.x + box.width / 2, box.y + box.height / 2, '#e8a33d', 16, 260);
    if (this.lives <= 0 || this.gap <= FARMER.gapMin) this.finish(false, 'caught');
    return EVENT_HIT | EVENT_STUMBLE;
  }

  finish(won, cause) {
    this.over = true;
    this.won = won;
    this.cause = cause;
    // A caught turkey ends up in the farmer's hands: close the gap so the
    // end frame shows the farmer right beside the turkey.
    if (!won) this.gap = 0;
  }

  /**
   * Advance the world one fixed step. `input` carries the polled movement
   * keys plus this step's jump edge: { left, right, slide, jump }.
   * Returns an events bitmask for sounds and feedback.
   */
  step(dt, input) {
    if (this.over) return 0;
    let events = 0;
    this.time += dt;

    // --- the turkey ---
    const turkey = this.turkey;
    if (input.jump) {
      if (turkey.onGround) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.onGround = false;
        turkey.flapsUsed = 0;
        turkey.sliding = false;
      } else if (turkey.flapsUsed === 0) {
        turkey.vy = TURKEY.flapVelocity;
        turkey.flapsUsed = 1;
      }
    }
    if (input.slide && turkey.onGround && turkey.slideTimer <= 0) {
      turkey.sliding = true;
      turkey.slideTimer = RUN.slideSeconds;
    }
    if (turkey.slideTimer > 0) {
      turkey.slideTimer -= dt;
      if (turkey.slideTimer <= 0) turkey.sliding = false;
    }
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.shake > 0) this.shake -= dt;

    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY.height) {
      turkey.y = GROUND_Y - TURKEY.height;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.flapsUsed = 0;
    }

    // --- speed, distance, the farmer's gap ---
    let speed = TURKEY.baseSpeed;
    if (input.left) speed -= 80;
    if (input.right) speed += 80;
    if (this.slowTimer > 0) speed -= TURKEY.stumbleSlow;
    this.speed = Math.max(120, speed);
    this.distance += this.speed * dt * METRES_PER_PIXEL;
    if (!this.over) {
      this.gap = Math.min(FARMER.gapMax, this.gap + FARMER.recoverPerSecond * dt);
    }

    // --- spawning ---
    if (this.distance >= this.nextObstacleAt && this.distance < GOAL_DISTANCE - 40) this.spawnObstacle();
    if (this.distance >= this.nextCornAt && this.distance < GOAL_DISTANCE - 20) this.spawnCornLine();

    // --- obstacles scroll and collide ---
    const box = this.turkeyBox;
    for (const obstacle of this.obstacles) {
      obstacle.x -= this.speed * dt;
      if (obstacle.hit || obstacle.x + obstacle.width < -40) continue;
      if (overlap(box, obstacle)) {
        if (obstacle.kind === KIND_PUDDLE) {
          obstacle.hit = true;
          this.slowTimer = 1.1;
          this.gap = Math.max(FARMER.gapMin, this.gap - 15);
          this.burst(box.x + 10, GROUND_Y - 6, '#7fa8c9', 10, 180);
          if (this.gap <= FARMER.gapMin) this.finish(false, 'caught');
        } else if (turkey.invulnerable <= 0) {
          events |= this.stumble(obstacle);
          if (this.over) return events | EVENT_OVER;
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.width > -60);

    // --- the farmer throws carving knives ---
    // Fairness rule: never throw while a solid obstacle is close ahead —
    // the player must never have to jump and slide at once.
    this.throwTimer -= dt;
    if (this.throwTimer <= 0 && !this.over) {
      let laneClear = true;
      for (const obstacle of this.obstacles) {
        if (obstacle.kind !== KIND_PUDDLE && !obstacle.hit) {
          const ahead = obstacle.x - (TURKEY.x + TURKEY.width);
          if (ahead > -20 && ahead < 380) laneClear = false;
        }
      }
      if (laneClear) this.throwKnife();
      else this.throwTimer = 0.8;
    }
    for (const knife of this.knives) {
      knife.x += knife.vx * dt;
      knife.angle += knife.spin * dt;
      if (turkey.invulnerable <= 0 && overlap(box, { x: knife.x - 16, y: knife.y - 6, width: 32, height: 12 })) {
        knife.spent = true;
        this.lives -= 1;
        this.hits.push({ time: +this.time.toFixed(2), distance: Math.floor(this.distance), kind: 'knife', lives: this.lives, gap: Math.round(this.gap) });
        this.turkey.invulnerable = RUN.invulnerableSeconds;
        this.gap = Math.max(FARMER.gapMin, this.gap - FARMER.knifeCost);
        this.shake = 0.3;
        this.burst(box.x + box.width / 2, box.y + 20, '#dfe6ea', 12, 220);
        events |= EVENT_HIT;
        if (this.lives <= 0 || this.gap <= FARMER.gapMin) {
          this.finish(false, 'caught');
          return events | EVENT_OVER;
        }
      }
    }
    this.knives = this.knives.filter((k) => !k.spent && k.x < VIEW.width + 60 && k.y < GROUND_Y + 40);

    // --- corn ---
    for (const corn of this.corns) {
      corn.x -= this.speed * dt;
      corn.bob += dt * 3;
      if (corn.taken || corn.x + corn.width < -40) continue;
      const cob = { x: corn.x, y: corn.y + Math.sin(corn.bob) * 4, width: corn.width, height: corn.height };
      if (overlap(box, cob)) {
        corn.taken = true;
        const golden = corn.kind === KIND_GOLDEN;
        this.bonus += golden ? RUN.goldenScore : RUN.cornScore;
        this.gap = Math.min(FARMER.gapMax, this.gap + FARMER.cornBonus);
        this.burst(cob.x + 17, cob.y + 17, golden ? '#ffd700' : '#f7d154', golden ? 14 : 8, 160);
        events |= golden ? EVENT_GOLDEN : EVENT_COLLECT;
      }
    }
    this.corns = this.corns.filter((c) => !c.taken && c.x + c.width > -60);

    // --- particles ---
    for (const particle of this.particles) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);

    // --- the farmer catches up, or the turkey reaches the gate ---
    if (this.gap <= FARMER.gapMin) {
      this.finish(false, 'caught');
      return events | EVENT_OVER;
    }
    if (this.distance >= GOAL_DISTANCE) {
      this.finish(true, 'escaped');
      return events | EVENT_OVER;
    }
    return events;
  }
}
