/* main.js — bootstrap: canvas, input, game loop, shot-mode hook. */

import { Game } from './game.js';
import { Input } from './input.js';

const canvas = document.getElementById('game');
const input = new Input();
input.attachMouse(canvas);
const game = new Game(canvas, input);
window.__game = game; // for play-testing and screenshots

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) game.setShot(shot);

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!game.frozen) {
    acc += dt;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      game.update();
      input.endFrame();
    }
  }
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
