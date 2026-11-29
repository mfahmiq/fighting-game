/* game.js — match flow: title, rounds, timer, K.O., best-of-3, CPU, shot modes. */

import { FIGHTERS, GROUND_Y, PROJECTILES, ROUND_TIME, ROUNDS_TO_WIN, VIEW_W } from './config.js';
import { Fighter, STATES } from './fighter.js';
import { Projectile, boxesOverlap, resolveMelee, resolveProjectile } from './combat.js';
import { Particles } from './particles.js';
import { SoundBank } from './audio.js';
import { drawStage } from './stage.js';
import { drawBanner, drawFighter, drawFloater, drawHUD, drawProjectile } from './render.js';
import { P1_KEYS, P2_KEYS } from './input.js';

export class Game {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sounds = new SoundBank();
    this.particles = new Particles();
    this.p1 = new Fighter(FIGHTERS.pyra, 440, 1);
    this.p2 = new Fighter(FIGHTERS.nessa, 840, -1);
    this.p2.cpu = true; // P2 is CPU until a human presses a P2 key
    this.projectiles = [];
    this.floaters = [];
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.t = 0;
    this.frozen = false;
    this.banner = null;
    this.winner = null;
    this.cpuTimer = 0;
    this.cpuPlan = 'approach';
    this.startBtn = { x: VIEW_W / 2 - 130, y: 470, w: 260, h: 64 };
    this.cpuBtn = { x: VIEW_W / 2 - 130, y: 548, w: 260, h: 44 };
  }

  get p1cpu() { return false; }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(440, 1);
    this.p2.reset(840, -1);
    this.projectiles = [];
    this.floaters = [];
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.hitstop = 0;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: 'First to 2 rounds takes the match', colour: '#ffffff' };
    this.sounds.round();
  }

  endRound(winner, reason) {
    this.winner = winner;
    winner.roundsWon++;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    if (loser.state !== STATES.KO) { loser.state = STATES.KO; loser.stateFrame = 0; loser.vy = -5; }
    winner.state = STATES.WIN;
    winner.stateFrame = 0;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.banner = {
      text: reason === 'time' ? 'TIME UP!' : 'K.O.!',
      sub: `${winner.name} WINS THE ROUND`,
      colour: reason === 'time' ? '#ffffff' : '#ffd23e',
    };
    this.particles.burst('ko', loser.x, loser.y - 90, '#ffd23e');
    this.sounds.ko();
    this.shake = 10;
  }

  endMatch() {
    this.phase = 'matchEnd';
    this.phaseFrame = 0;
    this.banner = {
      text: `${this.winner.name} WINS!`,
      sub: 'Press R or click to rematch',
      colour: '#ffd23e',
    };
  }

  addFloater(text, x, y, colour) {
    this.floaters.push({ text, x, y, colour, age: 0, life: 40 });
  }

  spawn(kind, x, y, colour) {
    this.particles.burst(kind, x, y, colour);
    if (kind === 'hit') this.sounds.hit();
    if (kind === 'block') this.sounds.block();
  }

  /** Simple CPU for P2: approach, strike in range, block sometimes, zone. */
  cpuIntent(me, foe) {
    this.cpuTimer--;
    if (this.cpuTimer <= 0) {
      this.cpuTimer = 14 + Math.floor(Math.random() * 18);
      const dist = Math.abs(foe.x - me.x);
      const r = Math.random();
      if (foe.attacking && r < 0.45) this.cpuPlan = 'block';
      else if (dist > 320 && me.meter >= 25 && r < 0.6) this.cpuPlan = 'special';
      else if (dist > 130) this.cpuPlan = 'approach';
      else if (dist > 95) this.cpuPlan = r < 0.5 ? 'kick' : 'approach';
      else this.cpuPlan = r < 0.45 ? 'jab' : r < 0.7 ? 'kick' : 'retreat';
    }
    const intent = { toward: false, away: false, jump: false, crouch: false, block: false, jab: false, kick: false, special: false };
    const dir = foe.x >= me.x ? 1 : -1;
    me.facing = dir;
    switch (this.cpuPlan) {
      case 'approach': intent.toward = true; break;
      case 'retreat': intent.away = true; break;
      case 'block': intent.block = true; intent.away = true; break;
      case 'jab': intent.jab = true; break;
      case 'kick': intent.kick = true; break;
      case 'special': intent.special = true; break;
      default: break;
    }
    return intent;
  }

  update() {
    this.t++;
    this.phaseFrame++;
    this.particles.ambient(this.t);

    if (this.phase === 'title') {
      if (this.input.mouse.clicked) {
        const m = this.input.mouse;
        if (m.x >= this.startBtn.x && m.x <= this.startBtn.x + this.startBtn.w &&
            m.y >= this.startBtn.y && m.y <= this.startBtn.y + this.startBtn.h) {
          this.sounds.ensure();
          this.startMatch();
        } else if (m.x >= this.cpuBtn.x && m.x <= this.cpuBtn.x + this.cpuBtn.w &&
            m.y >= this.cpuBtn.y && m.y <= this.cpuBtn.y + this.cpuBtn.h) {
          this.p2.cpu = !this.p2.cpu;
        }
      }
      if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
        this.sounds.ensure();
        this.startMatch();
      }
      // Idle demo fighters behind the title.
      this.p1.state = STATES.IDLE; this.p2.state = STATES.IDLE;
      this.p1.stateFrame++; this.p2.stateFrame++;
      this.particles.update();
      return;
    }

    if (this.phase === 'intro') {
      if (this.phaseFrame >= 90) {
        this.phase = 'fight';
        this.phaseFrame = 0;
        this.banner = { text: 'FIGHT!', sub: '', colour: '#ff5a3c' };
      }
      this.particles.update();
      return;
    }

    if (this.phase === 'roundEnd') {
      this.particles.update();
      for (const fl of this.floaters) fl.age++;
      this.floaters = this.floaters.filter((fl) => fl.age < fl.life);
      if (this.phaseFrame === 1) { /* banner holds */ }
      if (this.phaseFrame >= 150) {
        if (this.winner.roundsWon >= ROUNDS_TO_WIN) this.endMatch();
        else { this.round++; this.startRound(); }
      }
      // Winner idle-celebrates, loser stays down.
      this.winner.stateFrame++;
      return;
    }

    if (this.phase === 'matchEnd') {
      this.particles.update();
      if (this.input.wasPressed('KeyR') || this.input.mouse.clicked) this.startMatch();
      return;
    }

    // --- fight phase ---
    if (this.hitstop > 0) { this.hitstop--; this.particles.update(); return; }
    if (this.shake > 0) this.shake--;

    // Timer.
    this.timerAcc++;
    if (this.timerAcc >= 60) { this.timerAcc = 0; this.timer -= 1; }
    if (this.timer <= 0) {
      const winner = this.p1.hp === this.p2.hp ? (this.p1.x < this.p2.x ? this.p1 : this.p2)
        : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
      this.endRound(winner, 'time');
      return;
    }

    // A human pressing any P2 key takes P2 over from the CPU.
    if (this.p2.cpu && (this.input.wasPressed(P2_KEYS.left) || this.input.wasPressed(P2_KEYS.right) ||
        this.input.wasPressed(P2_KEYS.jab) || this.input.wasPressed(P2_KEYS.kick) || this.input.wasPressed(P2_KEYS.special))) {
      this.p2.cpu = false;
    }
    if (this.input.wasPressed('KeyC')) this.p2.cpu = !this.p2.cpu;
    if (this.input.wasPressed('KeyM')) this.sounds.muted = !this.sounds.muted;

    const i1 = this.input.readPlayer(P1_KEYS, this.p1.facing);
    const i2 = this.p2.cpu ? this.cpuIntent(this.p2, this.p1) : this.input.readPlayer(P2_KEYS, this.p2.facing);

    // Attack SFX + projectile spawn on the special's startup completion.
    for (const [f, intent] of [[this.p1, i1], [this.p2, i2]]) {
      if (intent.jab && f.startAttack('jab')) this.sounds.swing();
      else if (intent.kick && f.startAttack('kick')) this.sounds.swing();
      else if (intent.special && f.startAttack('special')) this.sounds.special();
    }

    this.p1.update(i1, this.p2);
    this.p2.update(i2, this.p1);
    this.p1.separate(this.p2);

    // Fire projectiles the moment a special becomes active.
    for (const f of [this.p1, this.p2]) {
      if (f.state === STATES.SPECIAL && f.stateFrame === f.def.moves.special.startup && !f.attackHasHit) {
        f.attackHasHit = true;
        const kind = f.def.moves.special.projectile;
        this.projectiles.push(new Projectile(kind, f.x + f.facing * 60, f.y - 110, f.facing, f));
      }
    }

    const hit1 = resolveMelee(this.p1, this.p2, this.spawn.bind(this));
    const hit2 = resolveMelee(this.p2, this.p1, this.spawn.bind(this));
    for (const hit of [hit1, hit2]) {
      if (!hit) continue;
      this.hitstop = hit.hitstop;
      this.shake = hit.type === 'hit' ? 5 : 2;
      if (hit.type === 'hit') {
        const target = hit === hit1 ? this.p2 : this.p1;
        this.addFloater(`-${hit.damage}`, target.x, target.y - target.height - 12, '#ffffff');
        if (target.hp <= 0) { this.endRound(hit === hit1 ? this.p1 : this.p2, 'ko'); return; }
      } else {
        const target = hit === hit1 ? this.p2 : this.p1;
        this.addFloater('BLOCK!', target.x, target.y - target.height - 12, '#9be4ff');
      }
    }
    for (const p of this.projectiles) {
      p.update();
      const foe = p.owner === this.p1 ? this.p2 : this.p1;
      const hit = resolveProjectile(p, foe, this.spawn.bind(this));
      if (hit) {
        this.hitstop = hit.hitstop;
        this.shake = 4;
        this.addFloater(hit.type === 'block' ? 'BLOCK!' : `-${hit.damage}`, foe.x, foe.y - foe.height - 12, hit.type === 'block' ? '#9be4ff' : '#ffffff');
        if (foe.hp <= 0) { this.endRound(p.owner, 'ko'); return; }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.particles.update();
    for (const fl of this.floaters) fl.age++;
    this.floaters = this.floaters.filter((fl) => fl.age < fl.life);
    if (this.banner && this.phaseFrame > 40) this.banner = null;
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    drawStage(ctx, this.t);
    for (const p of this.projectiles) drawProjectile(ctx, p);
    drawFighter(ctx, this.p2, this.t);
    drawFighter(ctx, this.p1, this.t);
    this.particles.draw(ctx);
    for (const fl of this.floaters) drawFloater(ctx, fl);
    ctx.restore();

    if (this.phase !== 'title') drawHUD(ctx, this);

    if (this.phase === 'title') this.drawTitle(ctx);
    else if (this.banner) drawBanner(ctx, this.banner.text, this.banner.sub, this.banner.colour);
    // CPU indicator.
    if (this.phase === 'fight' && this.p2.cpu) {
      ctx.save();
      ctx.textAlign = 'right';
      ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillText('P2 is CPU — press any P2 key to take over · C toggles CPU', VIEW_W - 60, 656);
      ctx.restore();
    }
  }

  drawTitle(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,8,16,0.55)';
    ctx.fillRect(0, 0, VIEW_W, 720);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff5a1a';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('EMBERFALL', VIEW_W / 2, 190);
    ctx.shadowColor = '#22b8e6';
    ctx.fillStyle = '#7fd4ef';
    ctx.fillText('DUEL', VIEW_W / 2, 280);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Pyra the Ember Knight  vs  Nessa the Tidecaller', VIEW_W / 2, 330);
    ctx.fillStyle = '#cfcfe0';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Best of 3 rounds · 60 seconds · first to 2 rounds takes the match', VIEW_W / 2, 366);
    ctx.fillStyle = '#9be4ff';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('P1 — A/D move · W jump · S crouch · hold Away to block · F jab · G heavy kick · H fireball', VIEW_W / 2, 410);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ crouch · hold Away to block · J jab · K heavy kick · L ice shard', VIEW_W / 2, 436);

    // Start button.
    const b = this.startBtn;
    ctx.fillStyle = '#ff7a1a';
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a0d05';
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('▶  START FIGHT', VIEW_W / 2, b.y + 42);
    // CPU toggle.
    const c = this.cpuBtn;
    ctx.fillStyle = this.p2.cpu ? '#0b5e8a' : '#3a3a4a';
    ctx.strokeStyle = '#7fd4ef'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(this.p2.cpu ? 'P2: CPU  (click to make it 2-player)' : 'P2: HUMAN  (click for CPU)', VIEW_W / 2, c.y + 29);
    ctx.restore();
  }

  /** Deterministic staged scenes for the entry screenshots. Freezes the frame. */
  setShot(name) {
    this.sounds.muted = true;
    const reset = () => {
      this.p1.reset(440, 1);
      this.p2.reset(840, -1);
      this.projectiles = [];
      this.floaters = [];
      this.particles.list = [];
      this.phase = 'fight';
      this.phaseFrame = 100;
      this.timer = 47;
      this.round = 1;
      this.banner = null;
    };
    if (name === 'cover') {
      reset();
      this.p1.x = 560; this.p2.x = 700;
      this.p1.hp = 100; this.p2.hp = 62;
      this.p1.meter = 60; this.p2.meter = 40;
      this.p1.state = STATES.KICK; this.p1.stateFrame = 10; // active kick
      this.p2.state = STATES.HIT; this.p2.stateFrame = 2;
      this.particles.burst('hit', 668, 500, '#ff8c1a');
      this.addFloater('-9', 700, 420, '#ffffff');
      this.particles.list.forEach((p) => { p.age = 4; });
    } else if (name === 'special') {
      reset();
      this.p1.x = 420; this.p2.x = 880;
      this.p1.hp = 78; this.p2.hp = 84;
      this.p1.state = STATES.SPECIAL; this.p1.stateFrame = 16;
      this.p2.state = STATES.SPECIAL; this.p2.stateFrame = 15;
      this.projectiles.push(new Projectile('fireball', 620, 490, 1, this.p1));
      this.projectiles.push(new Projectile('iceshard', 700, 490, -1, this.p2));
    } else if (name === 'block') {
      reset();
      this.p1.x = 540; this.p2.x = 660;
      this.p1.hp = 92; this.p2.hp = 88;
      this.p1.state = STATES.JAB; this.p1.stateFrame = 5; // active jab
      this.p2.state = STATES.BLOCK; this.p2.stateFrame = 6;
      this.particles.burst('block', 636, 500, '#9be4ff');
      this.addFloater('BLOCK!', 660, 420, '#9be4ff');
      this.particles.list.forEach((p) => { p.age = 3; });
    } else if (name === 'win') {
      reset();
      this.p1.x = 560; this.p2.x = 760;
      this.p1.hp = 41; this.p2.hp = 0;
      this.p1.roundsWon = 1; this.p2.roundsWon = 0;
      this.p1.state = STATES.WIN; this.p1.stateFrame = 30;
      this.p2.state = STATES.KO; this.p2.stateFrame = 40;
      this.p2.y = GROUND_Y;
      this.phase = 'roundEnd';
      this.phaseFrame = 40;
      this.winner = this.p1;
      this.banner = { text: 'K.O.!', sub: 'PYRA WINS THE ROUND', colour: '#ffd23e' };
      this.particles.burst('ko', 760, 520, '#ffd23e');
      this.particles.list.forEach((p) => { p.age = 6; });
    }
    this.frozen = true;
    this.t = 120;
  }
}
