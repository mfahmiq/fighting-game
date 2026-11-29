/* input.js — keyboard + mouse state, one binding table per player. */

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'KeyJ', kick: 'KeyK', special: 'KeyL',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered, consumed each frame
    this.mouse = { x: 0, y: 0, clicked: false };
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onMouse = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (1280 / r.width);
      this.mouse.y = (e.clientY - r.top) * (720 / r.height);
      this.mouse.clicked = true;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  attachMouse(canvas) {
    canvas.addEventListener('mousedown', this._onMouse);
  }

  held(code) { return this.down.has(code); }
  wasPressed(code) { return this.pressed.has(code); }

  /** Read one player's intent for this frame. `facing` is 1 (faces right) or -1. */
  readPlayer(keys, facing) {
    const toward = facing === 1 ? keys.right : keys.left;
    const away = facing === 1 ? keys.left : keys.right;
    return {
      toward: this.held(toward),
      away: this.held(away),
      jump: this.wasPressed(keys.up),
      crouch: this.held(keys.down),
      block: this.held(away) || (this.held(keys.down) && this.held(away)),
      jab: this.wasPressed(keys.jab),
      kick: this.wasPressed(keys.kick),
      special: this.wasPressed(keys.special),
    };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
