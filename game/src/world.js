// The world of Gobble Dash: one fixed-step simulation. The turkey runs in
// place at the left while the world scrolls; the farmer chases from behind and
// closes in on every stumble. Obstacles, corn and knives spawn ahead, the
// stages change as the distance grows, and the run ends caught or escaped.

import {
  FIELD, STEP, ESCAPE_METRES, PX_PER_METRE, TURKEY, RUNNER, FARMER,
  STAGES, OBSTACLES, CORN, SPAWN, DISTANCE_POINTS, createRandom,
} from './config.js';
import {
  KIND_HAY, KIND_FENCE, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE, KIND_BEAM,
  KIND_CORN, KIND_GOLD_CORN, FARM_KINDS, BARN_KINDS, KITCHEN_KINDS,
  makeObstacle, makeCornArc, makeDust, makeFeatherBurst, makeSparkle,
} from './entities.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_SHIELD = 4;
export const EVENT_STAGE = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_OVER = EVENT_CAUGHT | EVENT_ESCAPED;

function stageFor(metres) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (metres >= candidate.fromMetres) stage = candidate;
  }
  return stage;
}

function stageIndexFor(metres) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (metres >= STAGES[i].fromMetres) index = i;
  }
  return index;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      lives: RUNNER.lives,
      speed: RUNNER.baseSpeed,
      turkey: {
        x: TURKEY.x,
        y: FIELD.groundY - TURKEY.height,
        vy: 0,
        grounded: true,
        ducking: false,
        invulnerable: 0,
        runPhase: 0,
        blink: false,
        blinkTimer: 0,
      },
      farmerGap: FARMER.startGap,
      shield: false,
      shieldTimer: 0,
      obstacles: [],
      corns: [],
      particles: [],
      spawnTimer: 1.2,
      cornTimer: 1.6,
      dustTimer: 0,
      shake: 0,
      stage: STAGES[0],
      stageIndex: 0,
      over: false,
      outcome: null,
      flashTimer: 0,
    };
  }

  function reset() {
    const kept = state;
    const fresh = freshState();
    for (const key of Object.keys(fresh)) kept[key] = fresh[key];
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.ducking ? TURKEY.duckHeight : TURKEY.height;
    // The box follows the turkey's own y: a jumping turkey's box rises with
    // it, and a ducking turkey's box is shorter and sits on the ground.
    return { x: t.x + 8, y: t.y + (TURKEY.height - height), w: TURKEY.width - 18, h: height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function hitTurkey() {
    const t = state.turkey;
    if (t.invulnerable > 0 || state.over) return EVENT_NONE;
    if (state.shield) {
      state.shield = false;
      state.shieldTimer = 0;
      t.invulnerable = TURKEY.invulnerable;
      state.shake = 0.35;
      state.particles.push(...makeFeatherBurst(t.x + 30, t.y + 20, random));
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.farmerGap = Math.max(FARMER.catchGap, state.farmerGap - TURKEY.stumbleChase);
    t.invulnerable = TURKEY.invulnerable;
    t.vy = -320;
    t.grounded = false;
    state.shake = 0.5;
    state.flashTimer = 0.25;
    state.particles.push(...makeFeatherBurst(t.x + 30, t.y + 20, random));
    if (state.lives <= 0 || state.farmerGap <= FARMER.catchGap) {
      state.over = true;
      state.outcome = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  function spawnObstacle() {
    const kinds = state.stageIndex >= 2 ? KITCHEN_KINDS : state.stageIndex === 1 ? BARN_KINDS : FARM_KINDS;
    const kind = kinds[Math.floor(random() * kinds.length)];
    const x = FIELD.width + 40 + random() * 120;
    state.obstacles.push(makeObstacle(kind, x, random));
  }

  function spawnCorn() {
    const x = FIELD.width + 60 + random() * 160;
    state.corns.push(...makeCornArc(x, random));
  }

  function stepWorld(dt, jump, duck) {
    const t = state.turkey;
    state.time += dt;

    // Speed grows with distance, capped.
    state.speed = Math.min(
      RUNNER.maxSpeed,
      RUNNER.baseSpeed + state.distance * RUNNER.speedPerMetre,
    );
    const scroll = state.speed * dt;
    state.distance += scroll / PX_PER_METRE;
    state.score += scroll / PX_PER_METRE * DISTANCE_POINTS;

    // Stage changes.
    const nextStage = stageIndexFor(state.distance);
    let events = EVENT_NONE;
    if (nextStage !== state.stageIndex) {
      state.stageIndex = nextStage;
      state.stage = STAGES[nextStage];
      events |= EVENT_STAGE;
    }

    // The turkey: jump, duck, gravity, ground.
    t.ducking = duck && t.grounded;
    if (jump && t.grounded) {
      t.vy = TURKEY.jumpVelocity;
      t.grounded = false;
      t.ducking = false;
    }
    const gravity = TURKEY.gravity + (duck && !t.grounded ? TURKEY.duckGravity : 0);
    t.vy += gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY - TURKEY.height) {
      t.y = FIELD.groundY - TURKEY.height;
      t.vy = 0;
      t.grounded = true;
    }
    t.runPhase += dt * (state.speed / 28);
    if (t.invulnerable > 0) t.invulnerable -= dt;
    if (state.shieldTimer > 0) {
      state.shieldTimer -= dt;
      if (state.shieldTimer <= 0) state.shield = false;
    }
    if (state.flashTimer > 0) state.flashTimer -= dt;
    t.blinkTimer -= dt;
    if (t.blinkTimer <= 0) {
      t.blink = !t.blink;
      t.blinkTimer = t.blink ? 0.12 : 2.4 + random() * 2;
    }

    // The farmer: recovers ground while the turkey runs clean, closes on hits.
    if (!state.over) {
      state.farmerGap = Math.min(
        FARMER.startGap,
        state.farmerGap + FARMER.recoverPerSecond * dt,
      );
    }

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const interval = Math.max(
        SPAWN.minInterval,
        SPAWN.interval * Math.pow(SPAWN.intervalPerStage, state.stageIndex),
      );
      // The minimum is applied after the random factor, so a spawn gap is
    // never shorter than a jump can cover (about 0.8 s at top speed).
    state.spawnTimer = Math.max(
      SPAWN.minInterval,
      interval * (0.85 + random() * 0.4),
    );
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer = SPAWN.cornInterval * (0.8 + random() * 0.5);
    }

    // Move obstacles; falling knives drop from the sky first.
    const box = turkeyBox();
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const ob = state.obstacles[i];
      if (ob.fall) {
        ob.y += ob.vy * dt;
        if (ob.y >= FIELD.groundY - ob.height) {
          ob.y = FIELD.groundY - ob.height;
          ob.fall = 0;
        }
      } else {
        ob.x -= scroll;
      }
      if (ob.x + ob.width < -40) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (!ob.passed && ob.x + ob.width < t.x) {
        ob.passed = true;
        state.score += OBSTACLES[ob.kind].points;
      }
      if (!ob.fall && t.invulnerable <= 0) {
        // A beam hangs at head height: it only hits a turkey that is not
        // ducking under it. Every other obstacle must be jumped.
        if (ob.kind === KIND_BEAM && t.ducking) {
          // Safe: the turkey slides under the beam.
        } else {
          const obBox = { x: ob.x + 6, y: ob.y + 4, w: ob.width - 12, h: ob.height - 4 };
          if (overlaps(box, obBox)) events |= hitTurkey();
        }
      }
    }

    // Move corn; collect what the turkey touches.
    for (let i = state.corns.length - 1; i >= 0; i -= 1) {
      const corn = state.corns[i];
      corn.x -= scroll;
      corn.spin += dt * 3;
      if (corn.x + corn.width < -30) {
        state.corns.splice(i, 1);
        continue;
      }
      if (!corn.taken) {
        const cornBox = { x: corn.x, y: corn.y, w: corn.width, h: corn.height };
        if (overlaps(box, cornBox)) {
          corn.taken = true;
          state.corns.splice(i, 1);
          state.score += CORN.points;
          state.particles.push(...makeSparkle(corn.x + 13, corn.y + 13, random, corn.kind === KIND_GOLD_CORN));
          if (corn.kind === KIND_GOLD_CORN) {
            state.shield = true;
            state.shieldTimer = 8;
            events |= EVENT_SHIELD;
          } else {
            events |= EVENT_CORN;
          }
        }
      }
    }

    // Particles: dust while running, feathers and sparks drift and fade.
    state.dustTimer -= dt;
    if (t.grounded && state.dustTimer <= 0) {
      state.particles.push(makeDust(t.x + 10, FIELD.groundY, random));
      state.dustTimer = 0.09;
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'feather' ? 500 : 60) * dt;
      p.vx *= 0.98;
      p.life -= dt;
      if (p.life <= 0 || p.y > FIELD.groundY + 10) state.particles.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.4);

    // Escape?
    if (!state.over && state.distance >= ESCAPE_METRES) {
      state.over = true;
      state.outcome = 'escaped';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return {
    state,
    reset,
    /** Advance the world one fixed step. jump/duck are this step's inputs. */
    step(dt, jump, duck) {
      if (state.over) return EVENT_NONE;
      return stepWorld(dt, jump, duck);
    },
    /** The stage the current distance belongs to. */
    stageFor,
  };
}
