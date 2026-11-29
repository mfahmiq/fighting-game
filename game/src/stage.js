/* stage.js — the split volcano / glacier arena. Painted dark and flat so the
   fighters (bright orange vs bright cyan) always win the contrast fight. */

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

export function drawStage(ctx, t) {
  // Sky: deep indigo, split warm left / cold right.
  const sky = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  sky.addColorStop(0, '#2a1210');
  sky.addColorStop(0.5, '#141126');
  sky.addColorStop(1, '#0a1e2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 560);

  // Stars / embers drifting.
  for (let i = 0; i < 40; i++) {
    const x = (i * 173 + 40) % VIEW_W;
    const y = (i * 97 + 30) % 300;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 0.02 + i);
    ctx.fillStyle = i % 2 ? '#ffd9a0' : '#bfe9ff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Left: volcano silhouette with a glowing crater.
  ctx.fillStyle = '#1d0d0b';
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.lineTo(0, 300); ctx.lineTo(120, 210); ctx.lineTo(210, 250);
  ctx.lineTo(300, 330); ctx.lineTo(330, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff5a1a';
  ctx.beginPath();
  ctx.moveTo(120, 210); ctx.lineTo(210, 250); ctx.lineTo(165, 268); ctx.closePath(); ctx.fill();
  // Lava drips.
  ctx.fillStyle = '#ff8c1a';
  ctx.fillRect(150, 250, 6, 26 + 6 * Math.sin(t * 0.05));
  ctx.fillRect(178, 258, 5, 18);

  // Right: glacier silhouette.
  ctx.fillStyle = '#0d2733';
  ctx.beginPath();
  ctx.moveTo(VIEW_W, 560); ctx.lineTo(VIEW_W, 260); ctx.lineTo(1120, 190);
  ctx.lineTo(1030, 260); ctx.lineTo(960, 330); ctx.lineTo(930, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fd4ef';
  ctx.beginPath();
  ctx.moveTo(1120, 190); ctx.lineTo(1030, 260); ctx.lineTo(1085, 275); ctx.closePath(); ctx.fill();

  // Distant torches / ice crystals on the horizon.
  ctx.fillStyle = '#ff9a2a';
  ctx.fillRect(420, 520, 4, 26);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(422, 516, 7 + Math.sin(t * 0.08) * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9be4ff';
  ctx.beginPath(); ctx.moveTo(860, 548); ctx.lineTo(872, 512); ctx.lineTo(884, 548); ctx.closePath(); ctx.fill();

  // Arena floor: dark stone slabs with a warm/cold centre line.
  const floor = ctx.createLinearGradient(0, 560, VIEW_W, 0);
  floor.addColorStop(0, '#3a2418');
  floor.addColorStop(0.5, '#241d2b');
  floor.addColorStop(1, '#16303e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, VIEW_W, VIEW_H - 560);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 40; x < VIEW_W; x += 120) ctx.fillRect(x, 560, 2, 160);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(VIEW_W / 2 - 2, 560, 4, 160);
  // Centre emblem.
  ctx.strokeStyle = 'rgba(255,210,62,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 640, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 640, 30, 0, Math.PI * 2); ctx.stroke();
}
