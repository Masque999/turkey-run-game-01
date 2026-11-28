// Gobble Dash's screens and painting: title, play, pause and game over.
// The world scrolls under a parallax autumn backdrop; the HUD shows score,
// distance, hearts, shield and stage; hits shake the screen and flash it.

import { FIELD, PALETTE, FONT, FONT_DISPLAY, ESCAPE_METRES, FARMER, STAGES } from './config.js';
import {
  KIND_HAY, KIND_FENCE, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE, KIND_BEAM,
} from './entities.js';
import {
  drawTurkey, drawFarmer, drawHay, drawFence, drawPumpkin,
  drawOven, drawKnife, drawBeam, drawCorn, drawCloud, drawBarn, drawTree,
} from './art.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Backdrop layers, each with its own scroll factor for parallax depth. */
const CLOUDS = [
  { x: 120, y: 90, scale: 1.1, speed: 12 },
  { x: 480, y: 60, scale: 0.8, speed: 18 },
  { x: 820, y: 120, scale: 1.3, speed: 9 },
  { x: 1120, y: 70, scale: 0.9, speed: 15 },
];
const HILLS = [
  { x: 0, w: 420, h: 120, speed: 30 },
  { x: 380, w: 520, h: 150, speed: 30 },
  { x: 860, w: 460, h: 110, speed: 30 },
];
const TREES = [
  { x: 180, scale: 1.1, speed: 90 },
  { x: 560, scale: 0.9, speed: 90 },
  { x: 980, scale: 1.2, speed: 90 },
];
const BARNS = [
  { x: 700, scale: 0.9, speed: 60 },
  { x: 1500, scale: 1.1, speed: 60 },
];
const FENCE_POSTS = [
  { x: 0, speed: 200 },
  { x: 160, speed: 200 },
  { x: 320, speed: 200 },
  { x: 480, speed: 200 },
  { x: 640, speed: 200 },
  { x: 800, speed: 200 },
  { x: 960, speed: 200 },
  { x: 1120, speed: 200 },
  { x: 1280, speed: 200 },
];

function wrap(value, max) {
  return ((value % max) + max) % max;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawBackdrop(state, stage) {
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Sun (a low autumn sun; in the kitchen it glows like an oven light).
    ctx.fillStyle = stage.sun;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(1080, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(1080, 110, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Clouds drift slowly.
    const scroll = state.distance * 6;
    for (const cloud of CLOUDS) {
      const cx = wrap(cloud.x - scroll * 0.02 - state.time * cloud.speed * 0.1, FIELD.width + 220) - 110;
      drawCloud(ctx, cx, cloud.y, cloud.scale, 0.85);
    }

    // Far hills.
    ctx.fillStyle = stage.hillFar;
    for (const hill of HILLS) {
      const hx = wrap(hill.x - scroll * 0.05, FIELD.width + hill.w) - hill.w / 2;
      ctx.beginPath();
      ctx.ellipse(hx, FIELD.groundY, hill.w / 2, hill.h, 0, Math.PI, 0);
      ctx.fill();
    }

    // Barns on the middle layer (farmyard and barn stages).
    if (stage.id !== 'kitchen') {
      for (const barn of BARNS) {
        const bx = wrap(barn.x - scroll * 0.1, FIELD.width + 400) - 200;
        drawBarn(ctx, bx, FIELD.groundY, barn.scale, stage.hillNear);
      }
    }

    // Near hills and trees.
    ctx.fillStyle = stage.hillNear;
    ctx.beginPath();
    ctx.ellipse(300, FIELD.groundY + 20, 420, 90, 0, Math.PI, 0);
    ctx.ellipse(1050, FIELD.groundY + 20, 480, 110, 0, Math.PI, 0);
    ctx.fill();
    for (const tree of TREES) {
      const tx = wrap(tree.x - scroll * 0.16, FIELD.width + 160) - 80;
      drawTree(ctx, tx, FIELD.groundY, tree.scale, '#6e4522', '#e8703a');
    }

    // Ground.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // Grass tufts along the ground line.
    ctx.fillStyle = stage.grass;
    for (let x = 0; x < FIELD.width; x += 46) {
      const gx = wrap(x - scroll * 0.55, FIELD.width + 46) - 23;
      ctx.beginPath();
      ctx.moveTo(gx, FIELD.groundY);
      ctx.lineTo(gx + 5, FIELD.groundY - 12);
      ctx.lineTo(gx + 10, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Fence posts whipping past on the near layer (not in the kitchen).
    if (stage.id !== 'kitchen') {
      ctx.fillStyle = PALETTE.fenceWood;
      for (const post of FENCE_POSTS) {
        const px = wrap(post.x - scroll, FIELD.width + 160) - 80;
        ctx.fillRect(px, FIELD.groundY - 44, 8, 44);
      }
      ctx.fillRect(0, FIELD.groundY - 34, FIELD.width, 5);
    }
  }

  function drawObstacle(ob, time) {
    if (ob.kind === KIND_HAY) drawHay(ctx, ob.x, ob.y, ob.width, ob.height);
    else if (ob.kind === KIND_FENCE) drawFence(ctx, ob.x, ob.y, ob.width, ob.height);
    else if (ob.kind === KIND_PUMPKIN) drawPumpkin(ctx, ob.x, ob.y, ob.width, ob.height);
    else if (ob.kind === KIND_OVEN) drawOven(ctx, ob.x, ob.y, ob.width, ob.height, time * 4);
    else if (ob.kind === KIND_KNIFE) drawKnife(ctx, ob.x, ob.y, ob.width, ob.height, ob.tilt);
    else if (ob.kind === KIND_BEAM) drawBeam(ctx, ob.x, ob.y, ob.width, ob.height);
  }

  function drawHearts(lives, maxLives) {
    for (let i = 0; i < maxLives; i += 1) {
      const x = 30 + i * 34;
      const y = 34;
      ctx.fillStyle = i < lives ? PALETTE.heart : PALETTE.heartEmpty;
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
  }

  function drawHud(state) {
    // Top bar panel.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(16, 14, 560, 54);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 14, 560, 54);
    drawHearts(state.lives, 3);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Score ${Math.floor(state.score)}`, 140, 42);
    ctx.fillText(`${Math.floor(state.distance)} m`, 330, 42);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(state.stage.name, 460, 42);

    // Escape progress bar along the bottom.
    const progress = Math.min(1, state.distance / ESCAPE_METRES);
    ctx.fillStyle = 'rgba(46, 26, 12, 0.6)';
    ctx.fillRect(16, FIELD.height - 26, FIELD.width - 32, 12);
    ctx.fillStyle = PALETTE.goldCorn;
    ctx.fillRect(16, FIELD.height - 26, (FIELD.width - 32) * progress, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Escape at ${ESCAPE_METRES} m`, FIELD.width - 20, FIELD.height - 34);

    // Shield badge when the golden corn protects the turkey.
    if (state.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.beginPath();
      ctx.arc(FIELD.width - 52, 96, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#12303f';
      ctx.font = 'bold 22px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('S', FIELD.width - 52, 97);
    }

    // Farmer proximity warning: the closer he gets, the redder the edge.
    const danger = 1 - (state.farmerGap - FARMER.catchGap) / (FARMER.startGap - FARMER.catchGap);
    if (danger > 0.55) {
      ctx.fillStyle = `rgba(229, 83, 75, ${(danger - 0.55) * 0.9})`;
      ctx.fillRect(0, 0, 14, FIELD.height);
      ctx.fillRect(FIELD.width - 14, 0, 14, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('THE FARMER IS CLOSE!', FIELD.width / 2, 96);
    }
  }

  function drawWorld(state) {
    drawBackdrop(state, state.stage);
    for (const corn of state.corns) {
      drawCorn(ctx, corn.x + 13, corn.y + 13, 26, corn.kind === 'goldCorn', corn.spin);
    }
    for (const ob of state.obstacles) drawObstacle(ob, state.time);
    // The farmer, chasing from the left.
    const farmerX = state.turkey.x - state.farmerGap;
    drawFarmer(ctx, farmerX, 0, state.time * 9, state.farmerGap < 110);
    // The turkey, blinking while invulnerable.
    const t = state.turkey;
    if (t.invulnerable <= 0 || Math.floor(state.time * 12) % 2 === 0) {
      const height = t.ducking ? 38 : 58;
      drawTurkey(ctx, t.x, FIELD.groundY - height, 64, height, t.runPhase, t.ducking, t.blink);
    }
    // Shield bubble around the turkey.
    if (state.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(state.time * 6);
      ctx.beginPath();
      ctx.arc(t.x + 32, FIELD.groundY - 32, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Particles on top.
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === 'feather') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    drawWorld(state);
    ctx.fillStyle = 'rgba(30, 16, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 84px ${FONT_DISPLAY}`;
    ctx.fillText('GOBBLE DASH', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.goldCorn;
    ctx.font = `bold 30px ${FONT_DISPLAY}`;
    ctx.fillText('A turkey\'s great escape from Thanksgiving dinner', FIELD.width / 2, 246);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('Run right. Jump the hay, the fences and the pumpkins.', FIELD.width / 2, 330);
    ctx.fillText('Dodge the falling carving knives. Grab the corn. Outrun the farmer.', FIELD.width / 2, 362);
    ctx.fillText('Reach 1000 m and you are free — get caught and you are dinner.', FIELD.width / 2, 394);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = `bold 28px ${FONT_DISPLAY}`;
    ctx.fillText('SPACE / CLICK to jump      ↓ to duck      R to restart', FIELD.width / 2, 470);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT_DISPLAY}`;
    ctx.fillText('Press SPACE or click to start', FIELD.width / 2, 540);
    if (best > 0) {
      ctx.fillStyle = PALETTE.goldCorn;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 590);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 16, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('Paused', FIELD.width / 2, 320);
    ctx.font = `24px ${FONT}`;
    ctx.fillText('Press P or SPACE to keep running', FIELD.width / 2, 380);
  }

  function drawOver(state, best) {
    drawWorld(state);
    ctx.fillStyle = 'rgba(30, 16, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (state.outcome === 'escaped') {
      ctx.fillStyle = PALETTE.goldCorn;
      ctx.font = `bold 84px ${FONT_DISPLAY}`;
      ctx.fillText('ESCAPED!', FIELD.width / 2, 230);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `26px ${FONT}`;
      ctx.fillText('The turkey made it 1000 m — Thanksgiving is cancelled!', FIELD.width / 2, 300);
    } else {
      ctx.fillStyle = PALETTE.heart;
      ctx.font = `bold 84px ${FONT_DISPLAY}`;
      ctx.fillText('CAUGHT!', FIELD.width / 2, 230);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `26px ${FONT}`;
      ctx.fillText('The farmer got his turkey. Dinner is served...', FIELD.width / 2, 300);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`Score ${Math.floor(state.score)}    Distance ${Math.floor(state.distance)} m`, FIELD.width / 2, 380);
    if (Math.floor(state.score) >= best && best > 0) {
      ctx.fillStyle = PALETTE.goldCorn;
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillText('New best score!', FIELD.width / 2, 428);
    }
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = `bold 28px ${FONT_DISPLAY}`;
    ctx.fillText('Press R or click to run again', FIELD.width / 2, 500);
  }

  return {
    fit,
    /** Paint the current screen. `best` is the best score this visit. */
    draw(state, screen, best) {
      fit();
      ctx.save();
      if (state.shake > 0) {
        const magnitude = state.shake * 14;
        ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
      }
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) {
        drawWorld(state);
        drawHud(state);
        drawPaused();
      } else if (screen === SCREEN_OVER) drawOver(state, best);
      else {
        drawWorld(state);
        drawHud(state);
      }
      ctx.restore();
      if (state.flashTimer > 0) {
        ctx.fillStyle = `rgba(229, 83, 75, ${state.flashTimer * 1.6})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
    },
  };
}
