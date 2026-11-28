// Gobble Escape — every tuning number and colour in one place, so the
// world, the renderer and the screenshot autopilot all agree on the game.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const GOAL_DISTANCE = 1000; // metres of farm to cross to reach the forest gate
export const METRES_PER_PIXEL = 1 / 20; // 20 scrolled pixels earn one metre

export const TURKEY = {
  x: 260, // fixed screen position; the world scrolls past it
  width: 74,
  height: 64,
  slideHeight: 34,
  jumpVelocity: -880,
  flapVelocity: -620, // one mid-air flap per jump
  gravity: 2400,
  baseSpeed: 300, // world scroll, pixels per second
  stumbleSlow: 140, // speed lost for a moment after a stumble
};

export const FARMER = {
  width: 86,
  height: 112,
  gapStart: 140, // pixels behind the turkey when the run starts
  gapMax: 170, // the farmer never falls further back than this: he stays on screen
  gapMin: 0,
  recoverPerSecond: 26, // the gap grows back while the turkey runs clean
  stumbleCost: 50, // gap lost when the turkey trips on an obstacle
  knifeCost: 30, // gap lost when a thrown knife connects
  cornBonus: 9, // gap gained per corn cob eaten
  throwEvery: 6.0, // seconds between thrown carving knives
};

export const RUN = {
  lives: 3,
  cornScore: 50,
  goldenScore: 150,
  invulnerableSeconds: 1.4,
  slideSeconds: 0.8,
  step: 1 / 60, // fixed simulation step, seconds
};

// The four stretches of the escape, each with its own look and hazards.
export const STAGES = [
  { name: 'Farmyard', from: 0, to: 250, skyTop: '#f7b267', skyBottom: '#f4845f', hill: '#7a9b4e', ground: '#8a6b3f' },
  { name: 'Pumpkin Garden', from: 250, to: 500, skyTop: '#f9c784', skyBottom: '#e36414', hill: '#5f8f3e', ground: '#7d5a2e' },
  { name: 'Kitchen Yard', from: 500, to: 750, skyTop: '#e9a368', skyBottom: '#b4432f', hill: '#6b7f3a', ground: '#6e4f2a' },
  { name: 'Forest Edge', from: 750, to: 1000, skyTop: '#a8c686', skyBottom: '#5c7a4a', hill: '#3e6b34', ground: '#5b4630' },
];

export const PALETTE = {
  turkeyBody: '#8d5524',
  turkeyWing: '#6f3f16',
  turkeyHead: '#f4e3c2',
  turkeyBeak: '#e07b39',
  turkeyWattle: '#c0392b',
  turkeyTail: '#5d3a1a',
  turkeyTailTip: '#e8a33d',
  farmerHat: '#7a4a21',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#f0c8a0',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#4a2c14',
  cornYellow: '#f7d154',
  cornGreen: '#4e9b47',
  ovenBrick: '#9c4a2f',
  ovenFire: '#ff9f1c',
  fenceWood: '#7b5233',
  hayGold: '#d9a441',
};
