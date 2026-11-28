// Gobble Escape — everything the player sees, drawn fresh on canvas each
// frame from the world state: the autumn farm, the turkey, the chasing
// farmer, the hazards, the HUD and the title / end screens. No images,
// no fonts from the network: shapes and system fonts only.
import { FARMER, GOAL_DISTANCE, GROUND_Y, METRES_PER_PIXEL, STAGES, TURKEY, VIEW } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_OVEN, KIND_PUDDLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, 0, 3, 4, 1);
  ctx.bezierCurveTo(6, 0, 8, 2, 8, 3);
  ctx.bezierCurveTo(8, 2, 10, 0, 12, 1);
  ctx.bezierCurveTo(16, 3, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, x, y, time, sliding, running) {
  const legSwing = running ? Math.sin(time * 14) * 12 : 0;
  const bob = running && !sliding ? Math.abs(Math.sin(time * 14)) * 3 : 0;
  ctx.save();
  ctx.translate(x, y - bob);
  if (sliding) {
    // Low, flat slide: body stretched forward, tail up behind.
    ctx.fillStyle = '#8d5524';
    ctx.beginPath();
    ctx.ellipse(34, -16, 42, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.ellipse(-6, -22, 16, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e3c2';
    ctx.beginPath();
    ctx.arc(72, -26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(82, -28);
    ctx.lineTo(96, -23);
    ctx.lineTo(82, -19);
    ctx.closePath();
    ctx.fill();
  } else {
    // Tail feathers fanned behind.
    ctx.fillStyle = '#5d3a1a';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, -34);
      ctx.rotate(i * 0.42 - Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -20, 9, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a33d';
      ctx.beginPath();
      ctx.ellipse(0, -38, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.restore();
    }
    // Body and wing.
    ctx.fillStyle = '#8d5524';
    ctx.beginPath();
    ctx.ellipse(34, -30, 32, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f3f16';
    ctx.beginPath();
    ctx.ellipse(30, -28, 18, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head.
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(58, -58, 10, 26);
    ctx.fillStyle = '#f4e3c2';
    ctx.beginPath();
    ctx.arc(64, -62, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(74, -64);
    ctx.lineTo(88, -59);
    ctx.lineTo(74, -55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(70, -50, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(67, -65, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Running legs.
    ctx.strokeStyle = '#e07b39';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, -6);
    ctx.lineTo(22 + legSwing, 0);
    ctx.moveTo(42, -6);
    ctx.lineTo(46 - legSwing, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer(ctx, x, y, time, running) {
  const swing = running ? Math.sin(time * 11) * 10 : 0;
  ctx.save();
  ctx.translate(x, y);
  // Legs in overalls, mid-stride.
  ctx.strokeStyle = '#2e5fa3';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(28, -52);
  ctx.lineTo(22 + swing, 0);
  ctx.moveTo(48, -52);
  ctx.lineTo(54 - swing, 0);
  ctx.stroke();
  // Shirt and overalls body.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(18, -92, 52, 44);
  ctx.fillStyle = '#2e5fa3';
  ctx.fillRect(22, -72, 44, 26);
  // Reaching arm forward, knife arm back.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(66, -84);
  ctx.lineTo(86, -66);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -84);
  ctx.lineTo(2, -62);
  ctx.stroke();
  // Head, hat, moustache.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(44, -104, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(26, -122, 36, 10);
  ctx.fillRect(31, -134, 26, 14);
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(38, -96, 14, 4);
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(50, -106, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(18, -5);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-14, 5);
  ctx.lineTo(18, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(18, -6, 14, 12);
  ctx.restore();
}

function drawCorn(ctx, corn, time) {
  const y = corn.y + Math.sin(corn.bob) * 4;
  const golden = corn.kind === KIND_GOLDEN;
  ctx.save();
  if (golden) {
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = golden ? '#ffd700' : '#f7d154';
  ctx.beginPath();
  ctx.ellipse(corn.x + 17, y + 17, 12, 16, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(180,120,20,0.55)';
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(corn.x + 17 + col * 6, y + 17 + row * 8, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#4e9b47';
  ctx.beginPath();
  ctx.moveTo(corn.x + 8, y + 30);
  ctx.lineTo(corn.x + 2, y + 40);
  ctx.lineTo(corn.x + 14, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(corn.x + 26, y + 30);
  ctx.lineTo(corn.x + 32, y + 40);
  ctx.lineTo(corn.x + 20, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawObstacle(ctx, obstacle, time) {
  const { kind, x, y, width, height } = obstacle;
  if (kind === KIND_FENCE) {
    ctx.fillStyle = '#7b5233';
    ctx.fillRect(x, y, 8, height);
    ctx.fillRect(x + width - 8, y, 8, height);
    ctx.fillRect(x - 6, y + 14, width + 12, 9);
    ctx.fillRect(x - 6, y + 42, width + 12, 9);
  } else if (kind === KIND_HAY) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height - 8, width / 2, height - 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#b57e1e';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + width / 2 + i * 16, y + 12);
      ctx.lineTo(x + width / 2 + i * 20, y + height - 10);
      ctx.stroke();
    }
  } else if (kind === KIND_OVEN) {
    ctx.fillStyle = '#9c4a2f';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#7c3620';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 4, y + 4, width - 8, height - 8);
    ctx.beginPath();
    ctx.moveTo(x, y + height / 2);
    ctx.lineTo(x + width, y + height / 2);
    ctx.stroke();
    ctx.fillStyle = '#2b1a12';
    roundRect(ctx, x + 30, y + height - 52, 62, 48, 6);
    ctx.fill();
    const flicker = Math.sin(time * 13 + obstacle.seed * 9) * 6;
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(x + 36, y - 6);
    ctx.quadraticCurveTo(x + 48, y - 34 - flicker, x + 58, y - 6);
    ctx.quadraticCurveTo(x + 70, y - 26 - flicker, x + 82, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.moveTo(x + 46, y - 4);
    ctx.quadraticCurveTo(x + 56, y - 22, x + 68, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b6b6b';
    ctx.fillRect(x + width - 26, y - 26, 16, 28);
  } else if (kind === KIND_PUDDLE) {
    ctx.fillStyle = '#5d8fb5';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + width / 2 - 18, y + height / 2 - 2, 22, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackground(ctx, world, time) {
  const stage = world.stage;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Sun and drifting clouds.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const scroll = world.distance / METRES_PER_PIXEL;
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - scroll * 0.12) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 48, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills and the old red barn.
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, GROUND_Y - 130, 640, GROUND_Y - 40);
  ctx.quadraticCurveTo(960, GROUND_Y - 110, 1280, GROUND_Y - 30);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  const barnX = 980 - ((scroll * 0.25) % 1600);
  ctx.fillStyle = '#a93226';
  ctx.fillRect(barnX, GROUND_Y - 150, 150, 150);
  ctx.fillStyle = '#7b241c';
  ctx.beginPath();
  ctx.moveTo(barnX - 12, GROUND_Y - 148);
  ctx.lineTo(barnX + 75, GROUND_Y - 196);
  ctx.lineTo(barnX + 162, GROUND_Y - 148);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(barnX + 58, GROUND_Y - 92, 34, 92);
  // Trees marching past.
  ctx.fillStyle = '#3e6b34';
  for (let i = 0; i < 6; i += 1) {
    const tx = ((i * 260 - scroll * 0.5) % 1560 + 1560) % 1560 - 140;
    ctx.beginPath();
    ctx.moveTo(tx, GROUND_Y - 150);
    ctx.lineTo(tx + 34, GROUND_Y - 230);
    ctx.lineTo(tx + 68, GROUND_Y - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5b4630';
    ctx.fillRect(tx + 28, GROUND_Y - 152, 12, 40);
    ctx.fillStyle = '#3e6b34';
  }
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  // Fence posts and grass tufts scrolling by.
  ctx.fillStyle = '#7b5233';
  for (let i = 0; i < 10; i += 1) {
    const fx = ((i * 150 - scroll) % 1500 + 1500) % 1500 - 75;
    ctx.fillRect(fx, GROUND_Y - 42, 10, 42);
  }
  ctx.strokeStyle = '#4e9b47';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i += 1) {
    const gx = ((i * 97 - scroll * 1.0) % 1450 + 1450) % 1450 - 85;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 34);
    ctx.lineTo(gx + 4, GROUND_Y + 18);
    ctx.moveTo(gx + 8, GROUND_Y + 34);
    ctx.lineTo(gx + 12, GROUND_Y + 20);
    ctx.stroke();
  }
  // The forest gate, looming as the turkey nears freedom.
  const remaining = GOAL_DISTANCE - world.distance;
  if (remaining < 160) {
    const gateX = TURKEY.x + remaining / METRES_PER_PIXEL;
    ctx.fillStyle = '#2e4a26';
    ctx.fillRect(gateX - 14, GROUND_Y - 260, 28, 260);
    ctx.fillRect(gateX + 130, GROUND_Y - 260, 28, 260);
    ctx.fillStyle = '#3e6b34';
    ctx.beginPath();
    ctx.arc(gateX + 72, GROUND_Y - 262, 86, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f4e3c2';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM', gateX + 72, GROUND_Y - 200);
  }
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, 16, 14, 1248, 64, 12);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 48 + i * 40, 46, 30, i < world.lives);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}`, 170, 53);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(world.stage.name.toUpperCase(), 470, 51);
  // Distance bar to the forest gate.
  const barX = 700;
  const barWidth = 420;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, 30, barWidth, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#7fd069';
  const progress = Math.min(1, world.distance / GOAL_DISTANCE);
  roundRect(ctx, barX, 30, barWidth * progress, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.floor(world.distance)} / ${GOAL_DISTANCE} m`, barX, 66);
  ctx.textAlign = 'right';
  ctx.fillText(`GAP ${Math.round(world.gap)}`, 1248, 51);
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(30,16,4,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('GOBBLE ESCAPE', VIEW.width / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('A Thanksgiving Getaway', VIEW.width / 2, 262);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('The farmer wants you for dinner. Run 1000 m to the forest gate!', VIEW.width / 2, 316);
  ctx.fillStyle = '#fff';
  ctx.fillText('← → run  •  SPACE / CLICK jump (twice to flap)  •  ↓ slide under knives', VIEW.width / 2, 356);
  ctx.fillText('Eat corn to pull ahead. Dodge fences, hay, mud and the oven.', VIEW.width / 2, 392);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = Math.sin(Date.now() / 350) > 0 ? '#ffd97a' : '#fff';
  ctx.fillText('Press ENTER or CLICK to run', VIEW.width / 2, 462);
  if (best > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 512);
  }
}

function drawEnd(ctx, world, best) {
  ctx.fillStyle = world.won ? 'rgba(20,60,20,0.5)' : 'rgba(60,10,10,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.won ? '#b6f09a' : '#ffb3a7';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(world.won ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '30px system-ui, sans-serif';
  ctx.fillText(
    world.won
      ? 'You reached the forest gate — no Thanksgiving dinner today!'
      : 'The farmer got his Thanksgiving dinner... this time.',
    VIEW.width / 2, 300,
  );
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score}   •   Distance ${Math.floor(world.distance)} m`, VIEW.width / 2, 366);
  if (world.score >= best && world.score > 0) {
    ctx.fillStyle = '#ffd97a';
    ctx.fillText('New best score!', VIEW.width / 2, 416);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to run again', VIEW.width / 2, 480);
}

/** Draw one frame of the game. `screen` is title, play or over. */
export function drawGame(ctx, world, screen, best, paused) {
  ctx.save();
  if (world.shake > 0) {
    const magnitude = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawBackground(ctx, world, world.time);
  for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle, world.time);
  for (const corn of world.corns) {
    if (!corn.taken) drawCorn(ctx, corn, world.time);
  }
  for (const knife of world.knives) drawKnife(ctx, knife);
  // The farmer, then the turkey (blinking while invulnerable).
  drawFarmer(ctx, world.farmerX, GROUND_Y, world.time, screen === SCREEN_PLAY);
  const turkey = world.turkey;
  // The turkey blinks while invulnerable mid-run; on the end screen it is
  // always drawn, so the final frame shows the caught bird.
  if (screen !== SCREEN_PLAY || turkey.invulnerable <= 0 || Math.floor(world.time * 12) % 2 === 0) {
    const running = screen === SCREEN_PLAY && turkey.onGround;
    drawTurkey(ctx, TURKEY.x, GROUND_Y, world.time, turkey.sliding, running);
  }
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (screen === SCREEN_PLAY || screen === SCREEN_OVER) drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, best);
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', VIEW.width / 2, VIEW.height / 2);
  }
}
