// Every picture in Gobble Dash is drawn with canvas paths — no image files.
// The turkey, the farmer, each obstacle and the scrolling autumn scenery are
// all vector art in one autumn palette, so the game loads nothing at all.

import { FIELD, PALETTE } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

/** The turkey, facing right. runPhase drives the legs, duck lowers the body. */
export function drawTurkey(ctx, x, y, w, h, runPhase, duck, blink) {
  const ground = FIELD.groundY;
  const footY = ground;
  const bodyY = y + h * 0.52;
  const bodyRx = w * 0.42;
  const bodyRy = duck ? h * 0.3 : h * 0.38;
  const legSwing = Math.sin(runPhase) * 10;

  ctx.save();
  ctx.translate(x, 0);

  // Tail feathers, fanned behind.
  PALETTE.turkeyTail.forEach((color, i) => {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(6, bodyY - 6);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ellipse(ctx, -16, 0, 22, 8);
    ctx.restore();
  });

  // Legs, alternating with the run cycle; tucked when airborne.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, bodyY + bodyRy - 4);
  ctx.lineTo(w * 0.42 + legSwing, footY);
  ctx.moveTo(w * 0.58, bodyY + bodyRy - 4);
  ctx.lineTo(w * 0.58 - legSwing, footY);
  ctx.stroke();

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, w * 0.5, bodyY, bodyRx, bodyRy);

  // Wing, flapping a little with the run.
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.save();
  ctx.translate(w * 0.46, bodyY - 2);
  ctx.rotate(Math.sin(runPhase * 0.5) * 0.25 - 0.2);
  ellipse(ctx, 0, 0, w * 0.26, h * 0.2);
  ctx.restore();

  // Neck and head.
  const headX = w * 0.86;
  const headY = duck ? bodyY - h * 0.28 : y + h * 0.16;
  ctx.strokeStyle = PALETTE.turkeyBody;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(w * 0.72, bodyY - h * 0.18);
  ctx.lineTo(headX - 4, headY + 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, headX, headY, 11, 12);

  // Beak, wattle and eye.
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 22, headY + 3);
  ctx.lineTo(headX + 8, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ellipse(ctx, headX + 6, headY + 12, 4, 7);
  if (!blink) {
    ctx.fillStyle = '#241a12';
    ellipse(ctx, headX + 4, headY - 3, 2.4, 2.4);
  }
  ctx.restore();
}

/** The farmer, mid-stride, reaching forward with a net. */
export function drawFarmer(ctx, x, y, runPhase, angry) {
  const ground = FIELD.groundY;
  const legSwing = Math.sin(runPhase) * 12;
  ctx.save();
  ctx.translate(x, 0);

  // Legs and boots.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, ground - 52);
  ctx.lineTo(26 + legSwing, ground - 4);
  ctx.moveTo(38, ground - 52);
  ctx.lineTo(38 - legSwing, ground - 4);
  ctx.stroke();
  ctx.fillStyle = '#4a2e1a';
  ellipse(ctx, 26 + legSwing, ground - 2, 9, 4);
  ellipse(ctx, 38 - legSwing, ground - 2, 9, 4);

  // Overalls body.
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, 14, ground - 96, 44, 48, 8);
  // Shirt sleeves and reaching arm.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(52, ground - 84);
  ctx.lineTo(74, ground - 96 + Math.sin(runPhase * 0.5) * 4);
  ctx.stroke();
  // Net in the reaching hand.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(88, ground - 100, 16, 12, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(76, ground - 98);
  ctx.lineTo(98, ground - 106);
  ctx.moveTo(80, ground - 92);
  ctx.lineTo(96, ground - 96);
  ctx.stroke();

  // Head, beard and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 34, ground - 108, 13, 14);
  ctx.fillStyle = '#e8e2d4';
  ellipse(ctx, 34, ground - 98, 10, 6);
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 34, ground - 118, 20, 6);
  roundRect(ctx, 20, ground - 132, 28, 14, 4);
  if (angry) {
    ctx.strokeStyle = '#3a2415';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, ground - 112);
    ctx.lineTo(34, ground - 109);
    ctx.moveTo(44, ground - 112);
    ctx.lineTo(38, ground - 109);
    ctx.stroke();
  }
  ctx.restore();
}

/** A round hay bale with twine bands. */
export function drawHay(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
  ctx.fillStyle = PALETTE.hayDark;
  ellipse(ctx, x + w / 2, y + h / 2, w / 2 - 10, h / 2 - 10);
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h * 0.3);
  ctx.lineTo(x + w - 8, y + h * 0.3);
  ctx.moveTo(x + 8, y + h * 0.7);
  ctx.lineTo(x + w - 8, y + h * 0.7);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hay;
  for (let i = 0; i < 5; i += 1) {
    ellipse(ctx, x + 12 + i * 14, y + 8, 3, 6);
  }
}

/** A wooden fence section with two rails. */
export function drawFence(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.fenceWood;
  roundRect(ctx, x + 4, y, 10, h, 3);
  roundRect(ctx, x + w - 14, y, 10, h, 3);
  roundRect(ctx, x, y + h * 0.22, w, 10, 4);
  roundRect(ctx, x, y + h * 0.62, w, 10, 4);
  ctx.fillStyle = '#6e4522';
  ellipse(ctx, x + 9, y + 5, 3, 3);
  ellipse(ctx, x + w - 9, y + 5, 3, 3);
}

/** A ribbed pumpkin with a curly stem. */
export function drawPumpkin(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.pumpkin;
  ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
  ctx.strokeStyle = PALETTE.pumpkinDark;
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + i * w * 0.18, y + h / 2, w * 0.16, h / 2 - 3, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5a7a2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 4);
  ctx.quadraticCurveTo(x + w / 2 + 8, y - 6, x + w / 2 + 14, y - 2);
  ctx.stroke();
}

/** A kitchen oven, glowing from its window, with a pot on top. */
export function drawOven(ctx, x, y, w, h, glowPhase) {
  ctx.fillStyle = PALETTE.oven;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = '#2c2c34';
  roundRect(ctx, x + 8, y + 8, w - 16, 16, 4);
  // Glowing oven window.
  const glow = 0.6 + 0.4 * Math.sin(glowPhase);
  ctx.fillStyle = PALETTE.ovenGlow;
  ctx.globalAlpha = glow;
  roundRect(ctx, x + 16, y + 34, w - 32, h * 0.42, 6);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd9a0';
  roundRect(ctx, x + 22, y + 40, w - 44, 6, 3);
  // Burner knobs and a pot.
  ctx.fillStyle = '#dfe3ea';
  for (let i = 0; i < 3; i += 1) ellipse(ctx, x + 24 + i * 20, y + h - 16, 5, 5);
  ctx.fillStyle = '#7a4a26';
  roundRect(ctx, x + w * 0.3, y - 14, w * 0.4, 16, 6);
  ctx.fillStyle = '#c9ced6';
  roundRect(ctx, x + w * 0.3 - 4, y - 18, w * 0.4 + 8, 6, 3);
}

/** A low beam with hanging pots: it hangs at head height, duck under it. */
export function drawBeam(ctx, x, y, w, h) {
  ctx.fillStyle = '#6e4522';
  roundRect(ctx, x, y, w, 12, 4);
  ctx.fillStyle = '#8a5a2e';
  roundRect(ctx, x, y + 12, w, 6, 3);
  // Hanging pots and a pan.
  ctx.strokeStyle = '#3d3d46';
  ctx.lineWidth = 3;
  for (const px of [x + w * 0.25, x + w * 0.6]) {
    ctx.beginPath();
    ctx.moveTo(px, y + 18);
    ctx.lineTo(px, y + h - 6);
    ctx.stroke();
    ctx.fillStyle = '#7a4a26';
    ellipse(ctx, px, y + h - 2, 12, 8);
  }
  ctx.fillStyle = '#3d3d46';
  ellipse(ctx, x + w * 0.85, y + h - 4, 14, 5);
  ctx.fillStyle = '#e8703a';
  ellipse(ctx, x + w * 0.85, y + h - 8, 4, 4);
}

/** A carving knife, blade down, stuck at an angle. */
export function drawKnife(ctx, x, y, w, h, angle) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, -h * 0.5);
  ctx.lineTo(w * 0.4, -h * 0.5);
  ctx.lineTo(w * 0.28, h * 0.28);
  ctx.lineTo(0, h * 0.5);
  ctx.lineTo(-w * 0.28, h * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -w * 0.22, -h * 0.5 - 22, w * 0.44, 24, 5);
  ctx.fillStyle = '#dfe3ea';
  ellipse(ctx, 0, -h * 0.5 - 4, 3, 3);
  ctx.restore();
}

/** A corn cob, golden when it grants a shield. */
export function drawCorn(ctx, x, y, size, golden, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(spin) * 0.15);
  ctx.fillStyle = golden ? PALETTE.goldCorn : PALETTE.corn;
  ellipse(ctx, 0, 0, size * 0.32, size * 0.5);
  ctx.fillStyle = golden ? '#fff3b0' : '#e8b93c';
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ellipse(ctx, col * size * 0.14, row * size * 0.24, 2.2, 2.2);
    }
  }
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, size * 0.3);
  ctx.quadraticCurveTo(-size * 0.5, size * 0.7, -size * 0.2, size * 0.75);
  ctx.lineTo(size * 0.2, size * 0.75);
  ctx.quadraticCurveTo(size * 0.5, size * 0.7, size * 0.3, size * 0.3);
  ctx.closePath();
  ctx.fill();
  if (golden) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A soft round cloud. */
export function drawCloud(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff7e8';
  ellipse(ctx, x, y, 46 * scale, 18 * scale);
  ellipse(ctx, x - 28 * scale, y + 6 * scale, 28 * scale, 14 * scale);
  ellipse(ctx, x + 30 * scale, y + 6 * scale, 30 * scale, 15 * scale);
  ctx.restore();
}

/** A distant barn silhouette for the farmyard and barn stages. */
export function drawBarn(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.fillRect(-60, -70, 120, 70);
  ctx.beginPath();
  ctx.moveTo(-70, -70);
  ctx.lineTo(0, -110);
  ctx.lineTo(70, -70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-16, -34, 32, 34);
  ctx.restore();
}

/** A bare autumn tree with a few orange leaves left. */
export function drawTree(ctx, x, y, scale, trunk, leaf) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = trunk;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -70);
  ctx.moveTo(0, -40);
  ctx.lineTo(-24, -66);
  ctx.moveTo(0, -52);
  ctx.lineTo(24, -80);
  ctx.moveTo(0, -60);
  ctx.lineTo(-6, -92);
  ctx.stroke();
  ctx.fillStyle = leaf;
  ellipse(ctx, -26, -68, 8, 6);
  ellipse(ctx, 26, -82, 8, 6);
  ellipse(ctx, -6, -94, 8, 6);
  ellipse(ctx, 12, -60, 7, 5);
  ctx.restore();
}
