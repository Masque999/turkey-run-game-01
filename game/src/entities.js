// The things that populate Gobble Dash's world: obstacles, corn and particles.
// Each entity is a plain object with a kind, a position and a size; the world
// moves them, the renderer draws them by kind, and collisions read their boxes.

import { FIELD, OBSTACLES, CORN } from './config.js';

export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_BEAM = 'beam';
export const KIND_CORN = 'corn';
export const KIND_GOLD_CORN = 'goldCorn';

/** Obstacle kinds the farmyard and barn stages throw at the turkey. */
export const FARM_KINDS = [KIND_HAY, KIND_FENCE, KIND_PUMPKIN];
/** The barn adds low beams to duck under. */
export const BARN_KINDS = [KIND_HAY, KIND_FENCE, KIND_PUMPKIN, KIND_BEAM];
/** The kitchen adds ovens and knives to the barn's mix. */
export const KITCHEN_KINDS = [KIND_HAY, KIND_FENCE, KIND_PUMPKIN, KIND_BEAM, KIND_OVEN, KIND_KNIFE];

export function makeObstacle(kind, x, random) {
  const spec = OBSTACLES[kind];
  const obstacle = {
    kind,
    x,
    y: FIELD.groundY - spec.height,
    width: spec.width,
    height: spec.height,
    passed: false,
    // Knives swoop in from the sky instead of sitting on the ground.
    fall: kind === KIND_KNIFE ? 1 : 0,
    vy: 0,
    tilt: kind === KIND_KNIFE ? (random() - 0.5) * 0.5 : 0,
  };
  if (kind === KIND_KNIFE) {
    obstacle.y = -spec.height;
    obstacle.vy = 900 + random() * 300;
  }
  if (kind === KIND_BEAM) {
    // A beam hangs at head height: its box is above a ducking turkey's head.
    obstacle.y = FIELD.groundY - 80;
  }
  return obstacle;
}

export function makeCorn(x, y, golden) {
  return {
    kind: golden ? KIND_GOLD_CORN : KIND_CORN,
    x,
    y,
    width: CORN.size,
    height: CORN.size,
    taken: false,
    spin: Math.random() * Math.PI * 2,
  };
}

/** A rising arc of corn cobs the turkey can run through and collect. */
export function makeCornArc(startX, random) {
  const arc = [];
  const golden = random() < 0.18;
  for (let i = 0; i < CORN.arcSize; i += 1) {
    const t = i / (CORN.arcSize - 1);
    const arcX = startX + i * 44;
    const arcY = FIELD.groundY - 74 - Math.sin(t * Math.PI) * 110;
    arc.push(makeCorn(arcX, arcY, golden && i === 2));
  }
  return arc;
}

export function makeParticle(kind, x, y, vx, vy, life, size, color) {
  return { kind, x, y, vx, vy, life, maxLife: life, size, color };
}

/** Dust kicked up by running feet. */
export function makeDust(x, y, random) {
  return makeParticle(
    'dust',
    x + (random() - 0.5) * 20,
    y - random() * 6,
    -40 - random() * 60,
    -20 - random() * 40,
    0.5 + random() * 0.3,
    4 + random() * 5,
    '#d9c9a8',
  );
}

/** Feathers bursting out when the turkey is hit. */
export function makeFeatherBurst(x, y, random) {
  const feathers = [];
  for (let i = 0; i < 14; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 120 + random() * 220;
    feathers.push(makeParticle(
      'feather',
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 120,
      0.8 + random() * 0.5,
      4 + random() * 4,
      ['#e8e2d4', '#a0522d', '#d2691e'][i % 3],
    ));
  }
  return feathers;
}

/** Sparkles when corn is collected. */
export function makeSparkle(x, y, random, golden) {
  const sparks = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + random() * 0.4;
    sparks.push(makeParticle(
      'spark',
      x,
      y,
      Math.cos(angle) * 90,
      Math.sin(angle) * 90,
      0.4 + random() * 0.2,
      2 + random() * 3,
      golden ? '#ffd94a' : '#f2c94c',
    ));
  }
  return sparks;
}
