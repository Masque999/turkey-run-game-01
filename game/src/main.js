// Boot and the one loop for Gobble Dash: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the random pattern. ?shot=title|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop: it plays the real
// rules forward with a simple autopilot, paints the frame twice and sets
// window.__shotReady for a screenshot.
import { STEP, RUNNER, ESCAPE_METRES, createRandom } from './config.js';
import { createWorld, EVENT_HIT, EVENT_CORN, EVENT_SHIELD, EVENT_STAGE, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_RESTART, ACTION_PAUSE, ACTION_JUMP, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** The autopilot behind the screenshot scenes: jump in time for the speed,
 * and duck under low beams instead of jumping into them. A jump spends
 * about 0.8 s in the air, and the turkey's box must stay above the
 * obstacle's top until its tail has cleared the obstacle's far edge, so
 * the take-off point is the speed times the time the turkey spends above
 * the obstacle, minus the obstacle's width and the box insets. */
function autopilot(state) {
  const turkey = state.turkey;
  if (!turkey.grounded) return { jump: false, duck: false };
  let nearest = null;
  let nearestGap = Infinity;
  for (const ob of state.obstacles) {
    if (ob.fall) continue;
    // An obstacle stays "nearest" until its right edge is past the turkey's
    // back, so a beam is still ducked under while it passes overhead.
    if (ob.x + ob.width <= turkey.x + 8) continue;
    const gap = ob.x - (turkey.x + 64);
    if (gap < nearestGap) {
      nearestGap = gap;
      nearest = ob;
    }
  }
  if (!nearest) return { jump: false, duck: false };
  // A beam is ducked under for as long as it overlaps the turkey: once its
  // left edge has passed the turkey's nose it is still overhead, so it
  // stays the nearest obstacle until its right edge is past the turkey.
  if (nearest.kind === 'beam') return { jump: false, duck: nearestGap < 300 };
  if (nearestGap < 0) return { jump: false, duck: false };
  const jumpAt = Math.max(120, state.speed * 0.57 - nearest.width - 50);
  return { jump: nearestGap < jumpAt, duck: false };
}

function runShot(name) {
  const state = world.state;
  let screen = SCREEN_TITLE;
  let seconds = 0;
  let untilDistance = Infinity;
  if (name === 'play') {
    // Stop inside the farmyard (0-350 m) so the frame is mid-run gameplay.
    seconds = 12;
    untilDistance = 300;
  } else if (name === 'kitchen') {
    state.distance = 700;
    state.score = 700;
    // Stop at 930 m: still kitchen gameplay, 70 m short of the escape,
    // and far enough in that an oven or knife is mid-screen.
    seconds = 14;
    untilDistance = 930;
  } else if (name === 'end') {
    state.distance = 980;
    state.score = 980;
    seconds = 40;
  } else {
    seconds = 5;
  }
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (state.over || state.distance >= untilDistance) break;
    const move = autopilot(state);
    world.step(STEP, move.jump, move.duck);
  }
  if (name === 'end' && !state.over) {
    // The autopilot should have escaped by now; if it did not, the frame is
    // still a real end screen of a run that ended caught instead.
    state.over = true;
    state.outcome = state.outcome ?? 'caught';
  }
  screen = state.over ? SCREEN_OVER : name === 'title' ? SCREEN_TITLE : SCREEN_PLAY;
  let painted = 0;
  function paint() {
    // The title screen has no best score yet on a fresh load; the other
    // scenes show the run's own score.
    renderer.draw(state, screen, name === 'title' ? 0 : Math.floor(state.score));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${RUNNER.lives} lives. Outrun the farmer to ${ESCAPE_METRES} metres.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) best = Math.floor(world.state.score);
    if (world.state.outcome === 'escaped') audio.fanfare();
    else audio.caught();
    const done = world.state.outcome === 'escaped' ? 'Escaped' : 'Caught';
    announce(`${done}. Score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_JUMP) audio.unlock();
    // Space and click are jumps in play, but on the title and end screens
    // they are the start button: the input module files Space under jump
    // (it is checked before confirm), so start on either action here.
    if ((actions & (ACTION_CONFIRM | ACTION_JUMP)) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, false, false);
      return;
    }
    const jump = Boolean(actions & ACTION_JUMP) || input.isJumpHeld();
    const duck = input.isDucking();
    const events = world.step(STEP, jump, duck);
    if (events & EVENT_HIT) {
      audio.thud();
      if (world.state.lives === 1) announce('Hit. 1 life left.');
      else announce(`Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_CORN) audio.jingle();
    if (events & EVENT_SHIELD) audio.shield();
    if (events & EVENT_STAGE) {
      audio.stageUp();
      announce(`Now in ${world.state.stage.name}.`);
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Actions are read once per frame and shared by the menu and the steps:
    // a jump pressed this frame reaches the world's first step of the frame.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let firstStep = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(firstStep ? actions : 0);
        firstStep = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
