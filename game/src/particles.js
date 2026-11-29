/* particles.js — hit sparks, block rings, embers, splash and dust. */

export class Particles {
  constructor() { this.list = []; }

  burst(kind, x, y, colour) {
    if (kind === 'hit') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 3 + Math.random() * 6;
        this.list.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 14, colour: i % 3 ? '#ffe27a' : colour });
      }
      this.list.push({ kind: 'ring', x, y, age: 0, life: 10, colour: '#ffffff' });
    } else if (kind === 'block') {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i - 5) * 0.25;
        this.list.push({ kind: 'spark', x, y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, age: 0, life: 10, colour: '#9be4ff' });
      }
      this.list.push({ kind: 'ring', x, y, age: 0, life: 12, colour: '#7fd4ef' });
    } else if (kind === 'ko') {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 2 + Math.random() * 8;
        this.list.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, age: 0, life: 26, colour: i % 2 ? '#ffd23e' : '#ffffff' });
      }
    } else if (kind === 'dust') {
      for (let i = 0; i < 5; i++) {
        this.list.push({ kind: 'dust', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 1.5, vy: -0.4 - Math.random(), age: 0, life: 22, colour: '#8a7a68' });
      }
    }
  }

  ambient(t) {
    // Slow embers on the volcano side, snow motes on the glacier side.
    if (Math.floor(t) % 6 === 0 && this.list.length < 90) {
      this.list.push({ kind: 'ember', x: 60 + Math.random() * 300, y: 560, vx: (Math.random() - 0.5) * 0.4, vy: -0.8 - Math.random() * 0.8, age: 0, life: 120, colour: '#ff9a2a' });
      this.list.push({ kind: 'ember', x: 920 + Math.random() * 300, y: 560, vx: (Math.random() - 0.5) * 0.4, vy: -0.5 - Math.random() * 0.5, age: 0, life: 120, colour: '#bfe9ff' });
    }
  }

  update() {
    for (const p of this.list) {
      p.age++;
      p.x += p.vx; p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.25;
      if (p.kind === 'dust') p.vy -= 0.01;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      if (p.kind === 'spark') {
        ctx.globalAlpha = k;
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
        ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8 + p.age * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'ember') {
        ctx.globalAlpha = k * 0.7;
        ctx.fillStyle = p.colour;
        ctx.fillRect(p.x, p.y, 2.5, 2.5);
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = k * 0.5;
        ctx.fillStyle = p.colour;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4 + p.age * 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
