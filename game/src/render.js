/* render.js — draws fighters (original vector characters), HUD and banners. */

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

function limb(ctx, x1, y1, x2, y2, w, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Pose parameters derived from fighter state + animation frame. */
function pose(f, t) {
  const p = { lean: 0, crouch: 0, armExt: 0, legExt: 0, armRaise: 0, bob: 0, tilt: 0 };
  const fr = f.stateFrame;
  switch (f.state) {
    case 'idle': p.bob = Math.sin(t * 0.06 + f.x * 0.01) * 2; p.lean = 0.05; break;
    case 'walk': p.bob = Math.abs(Math.sin(f.walkPhase)) * 2; p.lean = 0.12; break;
    case 'jump': p.crouch = 0.25; p.lean = 0.1; break;
    case 'crouch': case 'block': p.crouch = 1; p.lean = f.state === 'block' ? -0.06 : 0.18; break;
    case 'jab': p.armExt = fr < 4 ? fr / 4 : fr < 7 ? 1 : Math.max(0, 1 - (fr - 7) / 8); p.lean = 0.22; break;
    case 'kick': p.legExt = fr < 9 ? fr / 9 : fr < 13 ? 1 : Math.max(0, 1 - (fr - 13) / 16); p.lean = -0.08; break;
    case 'special': p.armRaise = fr < 12 ? fr / 12 : fr < 14 ? 1 : Math.max(0, 1 - (fr - 14) / 20); p.lean = -0.1; break;
    case 'hit': p.lean = -0.35; p.tilt = 0.12; break;
    case 'blockstun': p.lean = -0.2; p.crouch = 0.5; break;
    case 'win': p.armRaise = 1; p.lean = -0.05; break;
    default: break;
  }
  return p;
}

function drawPyra(ctx, f, t) {
  const d = f.def;
  const p = pose(f, t);
  const raise = p.armRaise;
  const s = 1 - p.crouch * 0.28; // squash when crouching
  const hipY = -78 * s + p.bob * 0.4;
  const shoY = -128 * s + p.bob;
  const headY = -152 * s + p.bob;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.colour;
  const dark = flash ? '#ffe9c9' : d.dark;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  ctx.rotate(p.lean * 0.4 + p.tilt);

  if (f.state === 'ko') {
    // Lying flat on the ground, sword dropped beside.
    ctx.rotate(Math.PI / 2 * 0.96);
    ctx.translate(0, -14);
  }

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legSpread = p.legExt > 0 ? p.legExt * 46 : 12;
  if (f.state === 'jump') {
    limb(ctx, 0, hipY, -14, -34, 13, dark);
    limb(ctx, 0, hipY, 16, -30, 13, dark);
  } else if (p.legExt > 0) {
    limb(ctx, 0, hipY, -16, 0, 14, dark); // back leg planted
    limb(ctx, 0, hipY, legSpread + 18, -34, 14, dark); // front leg extended
    limb(ctx, legSpread + 18, -34, legSpread + 44, -30, 11, '#5a2c12'); // boot
  } else {
    limb(ctx, 0, hipY, -12 + step, 0, 14, dark);
    limb(ctx, 0, hipY, 12 - step, 0, 14, dark);
  }

  // Torso: broad armoured trapezoid + belt.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, hipY + 4); ctx.lineTo(30, hipY + 4);
  ctx.lineTo(24, shoY); ctx.lineTo(-24, shoY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : d.trim;
  ctx.fillRect(-30, hipY - 2, 60, 7);
  // Pauldrons.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(-26, shoY + 4, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, shoY + 4, 13, 0, Math.PI * 2); ctx.fill();
  // Chest emblem: flame.
  ctx.fillStyle = flash ? '#ffffff' : '#ffd23e';
  ctx.beginPath(); ctx.moveTo(0, shoY + 26); ctx.quadraticCurveTo(12, shoY + 8, 0, shoY + 2);
  ctx.quadraticCurveTo(-12, shoY + 8, 0, shoY + 26); ctx.fill();

  // Head: horned helm.
  ctx.fillStyle = flash ? '#ffffff' : '#8a8f98';
  ctx.beginPath(); ctx.arc(0, headY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = body;
  ctx.fillRect(-15, headY - 4, 30, 6); // visor slit band
  ctx.fillStyle = flash ? '#ffffff' : d.trim;
  ctx.beginPath(); ctx.moveTo(-14, headY - 8); ctx.lineTo(-30, headY - 26); ctx.lineTo(-8, headY - 12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, headY - 8); ctx.lineTo(30, headY - 26); ctx.lineTo(8, headY - 12); ctx.closePath(); ctx.fill();
  // Plume.
  ctx.fillStyle = '#ff3b1f';
  ctx.beginPath(); ctx.moveTo(-4, headY - 14); ctx.quadraticCurveTo(0, headY - 34, 6, headY - 14); ctx.closePath(); ctx.fill();

  // Arms + greatsword.
  const armY = shoY + 6;
  const reach = p.armExt * 52;
  if (f.state === 'block' || f.state === 'blockstun') {
    // Crossed guard, shield arc in front.
    limb(ctx, -6, armY, 26, armY + 6, 11, body);
    limb(ctx, 6, armY, 22, armY - 14, 11, body);
    ctx.strokeStyle = flash ? '#ffffff' : d.trim;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(34, armY - 6, 26, -1.2, 1.2); ctx.stroke();
  } else if (p.armRaise > 0) {
    // Both arms up, sword raised, ember glow at the tip.
    limb(ctx, -6, armY, -26, armY - 34 * raise, 11, body);
    limb(ctx, 6, armY, 22, armY - 40 * raise, 11, body);
    ctx.save();
    ctx.translate(22, armY - 40 * raise);
    ctx.rotate(-0.7);
    drawSword(ctx, flash);
    ctx.restore();
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 0.2);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(22, armY - 40 * raise - 52, 14, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // Rear arm back, front arm (with sword) thrusts on jab.
    limb(ctx, -6, armY, -24, armY + 18, 11, body);
    const hx = 10 + reach;
    const hy = armY + 4 - p.armExt * 6;
    limb(ctx, 6, armY, hx, hy, 11, body);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(p.armExt > 0.3 ? 0.05 : -0.5);
    drawSword(ctx, flash);
    ctx.restore();
  }
  ctx.restore();
}

function drawSword(ctx, flash) {
  ctx.fillStyle = flash ? '#ffffff' : '#e8ecf2';
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(52, -2); ctx.lineTo(52, 2); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-4, -9, 5, 18);
  ctx.fillStyle = '#5a2c12';
  ctx.fillRect(-16, -4, 12, 8);
}

function drawNessa(ctx, f, t) {
  const d = f.def;
  const p = pose(f, t);
  const raise = p.armRaise;
  const s = 1 - p.crouch * 0.28;
  const hipY = -72 * s + p.bob * 0.4;
  const shoY = -118 * s + p.bob;
  const headY = -140 * s + p.bob;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.colour;
  const dark = flash ? '#d8f4ff' : d.dark;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  ctx.rotate(p.lean * 0.4 + p.tilt);

  if (f.state === 'ko') {
    ctx.rotate(Math.PI / 2 * 0.96);
    ctx.translate(0, -12);
  }

  // Robe: flowing bell shape, wider at the hem.
  const hemW = 34 + Math.sin(t * 0.05 + f.x) * 3;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-hemW, 0); ctx.lineTo(hemW, 0);
  ctx.lineTo(20, shoY); ctx.lineTo(-20, shoY); ctx.closePath(); ctx.fill();
  // Robe trim + wave pattern.
  ctx.fillStyle = flash ? '#ffffff' : d.trim;
  ctx.fillRect(-hemW, -8, hemW * 2, 5);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    const wx = i * 12;
    ctx.moveTo(wx - 6, shoY + 34); ctx.quadraticCurveTo(wx, shoY + 26, wx + 6, shoY + 34);
  }
  ctx.stroke();
  // Sash.
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-22, hipY - 4, 44, 6);

  // Legs only visible on kick / jump.
  if (p.legExt > 0) {
    limb(ctx, 0, -30, p.legExt * 52, -26, 10, '#e8c9a8');
  } else if (f.state === 'jump') {
    limb(ctx, 0, -20, -10, -6, 9, '#e8c9a8');
    limb(ctx, 0, -20, 12, -8, 9, '#e8c9a8');
  }

  // Head: hood + face.
  ctx.fillStyle = flash ? '#ffffff' : dark;
  ctx.beginPath(); ctx.arc(0, headY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : d.trim;
  ctx.beginPath(); ctx.moveTo(-15, headY - 2); ctx.quadraticCurveTo(0, headY - 30, 15, headY - 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#f4d7b8';
  ctx.beginPath(); ctx.arc(2, headY + 1, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12303e';
  ctx.fillRect(4, headY - 2, 3, 3);
  ctx.fillRect(11, headY - 2, 3, 3);

  // Arms + staff.
  const armY = shoY + 6;
  const reach = p.armExt * 48;
  if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, -6, armY, 24, armY + 4, 9, body);
    limb(ctx, 6, armY, 20, armY - 12, 9, body);
    ctx.strokeStyle = flash ? '#ffffff' : '#9be4ff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(32, armY - 4, 24, -1.2, 1.2); ctx.stroke();
  } else if (p.armRaise > 0) {
    // Staff raised, orb glowing.
    limb(ctx, -6, armY, -22, armY - 30 * raise, 9, body);
    limb(ctx, 6, armY, 20, armY - 36 * raise, 9, body);
    ctx.save();
    ctx.translate(20, armY - 36 * raise);
    ctx.rotate(0.15);
    drawStaff(ctx, flash, t);
    ctx.restore();
  } else {
    limb(ctx, -6, armY, -20, armY + 16, 9, body);
    const hx = 8 + reach;
    const hy = armY + 2 - p.armExt * 4;
    limb(ctx, 6, armY, hx, hy, 9, body);
    if (p.armExt > 0.2) {
      // Water wisp at the palm on jab.
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#9be4ff';
      ctx.beginPath(); ctx.arc(hx + 14, hy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Staff held low in the rear hand.
    ctx.save();
    ctx.translate(-20, armY + 16);
    ctx.rotate(0.35);
    drawStaff(ctx, flash, t);
    ctx.restore();
  }
  ctx.restore();
}

function drawStaff(ctx, flash, t) {
  ctx.strokeStyle = flash ? '#ffffff' : '#7a5a34';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -46); ctx.stroke();
  const pulse = 6 + Math.sin(t * 0.15) * 2;
  ctx.fillStyle = flash ? '#ffffff' : '#37c8f2';
  ctx.beginPath(); ctx.arc(0, -52, pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dff8ff';
  ctx.beginPath(); ctx.arc(0, -52, pulse * 0.45, 0, Math.PI * 2); ctx.fill();
}

export function drawFighter(ctx, f, t) {
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'pyra') drawPyra(ctx, f, t);
  else drawNessa(ctx, f, t);
}

export function drawProjectile(ctx, p) {
  const s = p.spec;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === 'fireball') {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = s.colour;
    ctx.beginPath(); ctx.arc(0, 0, s.radius + 10 + Math.sin(p.age * 0.4) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = s.colour;
    ctx.beginPath(); ctx.arc(0, 0, s.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = s.core;
    ctx.beginPath(); ctx.arc(-p.dir * 3, 0, s.radius * 0.55, 0, Math.PI * 2); ctx.fill();
    // Flame tail.
    ctx.fillStyle = s.colour;
    ctx.beginPath();
    ctx.moveTo(-p.dir * s.radius, -6);
    ctx.lineTo(-p.dir * (s.radius + 26), 0);
    ctx.lineTo(-p.dir * s.radius, 6);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.rotate(p.dir * p.age * 0.12);
    ctx.fillStyle = s.colour;
    ctx.beginPath();
    ctx.moveTo(0, -s.radius - 6); ctx.lineTo(s.radius * 0.7, 0);
    ctx.lineTo(0, s.radius + 6); ctx.lineTo(-s.radius * 0.7, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = s.core;
    ctx.beginPath();
    ctx.moveTo(0, -s.radius * 0.5); ctx.lineTo(s.radius * 0.35, 0);
    ctx.lineTo(0, s.radius * 0.5); ctx.lineTo(-s.radius * 0.35, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawHUD(ctx, g) {
  const { p1, p2, timer, round } = g;
  const barW = 480, barH = 26, y = 26;
  // Name plates.
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = p1.def.trim;
  ctx.fillText(`${p1.name} — ${p1.def.title}`, 60, y - 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.def.trim;
  ctx.fillText(`${p2.name} — ${p2.def.title}`, VIEW_W - 60, y - 6);

  // Health bars (P1 drains from the right edge, P2 from the left).
  drawHealthBar(ctx, 60, y, barW, barH, p1.hp / 100, p1.def.colour, 'left');
  drawHealthBar(ctx, VIEW_W - 60 - barW, y, barW, barH, p2.hp / 100, p2.def.colour, 'right');
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(76 + i * 24, y + barH + 16, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 76 - i * 24, y + barH + 16, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#101018';
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, y + 22, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), VIEW_W / 2, y + 32);
  // Round label.
  ctx.fillStyle = '#cfcfe0';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`ROUND ${round}`, VIEW_W / 2, y + barH + 34);

  // Meter bars (bottom corners) + labels.
  drawMeter(ctx, 60, VIEW_H - 34, p1);
  drawMeter(ctx, VIEW_W - 60 - 300, VIEW_H - 34, p2);
  ctx.fillStyle = '#cfcfe0';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('METER — special costs 25', 60, VIEW_H - 40);
  ctx.textAlign = 'right';
  ctx.fillText('METER — special costs 25', VIEW_W - 60, VIEW_H - 40);
}

function drawHealthBar(ctx, x, y, w, h, frac, colour, side) {
  ctx.fillStyle = '#1a1a26';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3d0a0a';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac > 0.5 ? colour : frac > 0.25 ? '#ffb347' : '#ff3b1f';
  if (side === 'left') ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Segments.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let i = 1; i < 4; i++) ctx.fillRect(x + (w / 4) * i - 1, y, 2, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

function drawMeter(ctx, x, y, f) {
  const w = 300, h = 12;
  ctx.fillStyle = '#1a1a26';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = f.def.colour;
  ctx.fillRect(x, y, w * (f.meter / 100), h);
  if (f.meter >= 25) {
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }
}

export function drawBanner(ctx, text, sub, colour) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = colour || '#ffd23e';
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, VIEW_W / 2, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 384);
  }
  ctx.restore();
}

export function drawFloater(ctx, fl) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - fl.age / fl.life);
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = fl.colour;
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 6;
  ctx.fillText(fl.text, fl.x, fl.y - fl.age * 1.2);
  ctx.restore();
}
