/* fighter.js — one fighter: state machine, movement, attacks, damage. */

import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch',
  JAB: 'jab', KICK: 'kick', SPECIAL: 'special',
  BLOCK: 'block', HIT: 'hit', BLOCKSTUN: 'blockstun', KO: 'ko', WIN: 'win',
};

const ATTACK_STATE = { jab: STATES.JAB, kick: STATES.KICK, special: STATES.SPECIAL };

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.state = STATES.IDLE;
    this.stateFrame = 0;
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.attackHasHit = false;
    this.onGround = true;
    this.flash = 0; // white hit flash frames
    this.walkPhase = 0;
    this.cpu = false;
  }

  get height() { return this.state === STATES.CROUCH || this.state === STATES.BLOCK ? this.def.height * 0.72 : this.def.height; }
  get width() { return this.def.width; }
  get busy() {
    return [STATES.JAB, STATES.KICK, STATES.SPECIAL, STATES.HIT, STATES.BLOCKSTUN, STATES.KO].includes(this.state);
  }
  get attacking() { return [STATES.JAB, STATES.KICK, STATES.SPECIAL].includes(this.state); }

  moveData() {
    if (!this.attacking) return null;
    const key = this.state; // jab | kick | special
    return this.def.moves[key];
  }

  /** Is the current attack in its active (can-hit) frames? */
  attackActive() {
    const m = this.moveData();
    if (!m) return false;
    const f = this.stateFrame;
    return f >= m.startup && f < m.startup + m.active;
  }

  attackDone() {
    const m = this.moveData();
    return m && this.stateFrame >= m.startup + m.active + m.recovery;
  }

  hurtBox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  attackBox() {
    const m = this.moveData();
    if (!m || m.reach === 0) return null;
    const dir = this.facing;
    return {
      x: dir === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 - m.reach + 6,
      y: this.y - this.height + (this.state === STATES.KICK ? 34 : 58),
      w: m.reach,
      h: this.state === STATES.KICK ? 26 : 22,
    };
  }

  startAttack(kind) {
    if (this.busy || this.state === STATES.JUMP) return false;
    if (kind === 'special' && this.meter < 25) return false;
    if (kind === 'special') this.meter -= 25;
    this.state = ATTACK_STATE[kind];
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.vx = 0;
    return true;
  }

  takeHit(damage, knock, hitstop, opts = {}) {
    if (this.state === STATES.KO) return 0;
    const blocking = opts.blocking || this.state === STATES.BLOCK;
    if (blocking) {
      this.hp = Math.max(0, this.hp - 1); // chip damage
      this.state = STATES.BLOCKSTUN;
      this.stateFrame = 0;
      this.vx = this.facing * -1.2;
      this.meter = Math.min(100, this.meter + 4);
      return { blocked: true, hitstop: 3 };
    }
    this.hp = Math.max(0, this.hp - damage);
    this.state = this.hp <= 0 ? STATES.KO : STATES.HIT;
    this.stateFrame = 0;
    this.vx = this.facing * -knock;
    this.vy = this.hp <= 0 ? -6 : 0;
    this.flash = 4;
    this.meter = Math.min(100, this.meter + 6);
    if (this.hp <= 0) this.vy = -7;
    return { blocked: false, hitstop };
  }

  update(intent, opponent) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;

    if (this.state === STATES.KO) {
      this.y = Math.min(GROUND_Y, this.y + (this.vy += 0.6));
      this.x += this.vx; this.vx *= 0.9;
      return;
    }
    if (this.state === STATES.HIT || this.state === STATES.BLOCKSTUN) {
      const stun = this.state === STATES.HIT ? 14 : 9;
      if (this.stateFrame >= stun) { this.state = STATES.IDLE; this.stateFrame = 0; }
      this.x += this.vx; this.vx *= 0.85;
      this.clamp();
      return;
    }
    if (this.attacking) {
      if (this.attackDone()) { this.state = STATES.IDLE; this.stateFrame = 0; }
      this.clamp();
      return;
    }

    // Face the opponent whenever free.
    this.facing = opponent.x >= this.x ? 1 : -1;

    if (intent.jump && this.onGround) {
      this.vy = -this.def.jumpSpeed;
      this.onGround = false;
      this.state = STATES.JUMP;
      this.stateFrame = 0;
    }
    if (!this.onGround) {
      this.vy += 0.65;
      this.y += this.vy;
      this.x += this.vx;
      if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; this.onGround = true; this.state = STATES.IDLE; this.stateFrame = 0; }
      if (intent.toward) this.vx = this.facing * this.def.walkSpeed * 0.8;
      else if (intent.away) this.vx = -this.facing * this.def.walkSpeed * 0.8;
      else this.vx *= 0.9;
      this.clamp();
      return;
    }
    if (intent.jab) { this.startAttack('jab'); return; }
    if (intent.kick) { this.startAttack('kick'); return; }
    if (intent.special) { this.startAttack('special'); return; }

    if (intent.block || (intent.away && !intent.toward)) {
      this.state = STATES.BLOCK; this.vx = 0;
    } else if (intent.crouch) {
      this.state = STATES.CROUCH; this.vx = 0;
    } else if (intent.toward || intent.away) {
      this.state = STATES.WALK;
      this.vx = (intent.toward ? this.facing : -this.facing) * this.def.walkSpeed;
      this.walkPhase += 0.25;
    } else {
      this.state = STATES.IDLE; this.vx = 0;
    }
    this.x += this.vx;
    this.clamp();
  }

  clamp() {
    this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
  }

  /** Keep the two fighters from walking through each other. */
  separate(other) {
    const minGap = (this.width + other.width) / 2 - 4;
    const dx = other.x - this.x;
    if (Math.abs(dx) < minGap && Math.abs(this.y - other.y) < 120) {
      const push = (minGap - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      this.x -= dir * push;
      other.x += dir * push;
      this.clamp(); other.clamp();
    }
  }

  reset(x, facing) {
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.state = STATES.IDLE; this.stateFrame = 0;
    this.hp = 100; this.meter = 0; this.onGround = true; this.flash = 0;
  }
}
