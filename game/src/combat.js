/* combat.js — hit resolution, projectiles, hitstop bookkeeping. */

import { PROJECTILES } from './config.js';

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Projectile {
  constructor(kind, x, y, dir, owner) {
    const spec = PROJECTILES[kind];
    this.kind = kind;
    this.spec = spec;
    this.x = x; this.y = y;
    this.dir = dir;
    this.owner = owner;
    this.dead = false;
    this.age = 0;
  }
  update() {
    this.age++;
    this.x += this.dir * this.spec.speed;
    if (this.x < 40 || this.x > 1240) this.dead = true;
  }
  box() {
    const r = this.spec.radius;
    return { x: this.x - r, y: this.y - r, w: r * 2, h: r * 2 };
  }
}

/**
 * Resolve one frame of melee: if `attacker`'s active attack box touches
 * `defender`'s hurt box, apply the hit. Returns a hit event or null.
 * `spawn` is the particle/audio hook: spawn(kind, x, y).
 */
export function resolveMelee(attacker, defender, spawn) {
  if (!attacker.attackActive() || attacker.attackHasHit) return null;
  const box = attacker.attackBox();
  if (!box) return null;
  if (!boxesOverlap(box, defender.hurtBox())) return null;
  attacker.attackHasHit = true;
  const move = attacker.moveData();
  const blocking = defender.state === 'block';
  const hx = box.x + (attacker.facing === 1 ? box.w : 0);
  const hy = box.y + box.h / 2;
  const res = defender.takeHit(move.damage, move.knock, move.hitstop, { blocking });
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  spawn(blocking ? 'block' : 'hit', hx, hy, attacker.def.colour);
  return { type: blocking ? 'block' : 'hit', damage: move.damage, hitstop: res.hitstop, x: hx, y: hy };
}

export function resolveProjectile(p, defender, spawn) {
  if (p.dead) return null;
  if (!boxesOverlap(p.box(), defender.hurtBox())) return null;
  p.dead = true;
  const blocking = defender.state === 'block';
  const res = defender.takeHit(p.spec.damage, 4, 6, { blocking });
  spawn(blocking ? 'block' : 'hit', p.x, p.y, p.spec.colour);
  return { type: blocking ? 'block' : 'hit', damage: p.spec.damage, hitstop: res.hitstop, x: p.x, y: p.y };
}
