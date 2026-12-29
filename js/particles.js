(function () {
  'use strict';

  window.DashArena = window.DashArena || {};

  const MAX_PARTICLES = 260;
  const MAX_SPARKS = 140;
  const MAX_RIBBONS = 40;
  const MAX_AFTERIMAGES = 32;

  function swapPop(arr, index) {
    const last = arr.length - 1;
    if (index !== last) {
      arr[index] = arr[last];
    }
    arr.pop();
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.sparks = [];
      this.flashes = [];
      this.shards = [];
      this.slashes = [];
      this.afterimages = [];
      this.ribbons = [];
      this.texts = [];
      this.rings = [];
    }

    clear() {
      this.particles.length = 0;
      this.sparks.length = 0;
      this.flashes.length = 0;
      this.shards.length = 0;
      this.slashes.length = 0;
      this.afterimages.length = 0;
      this.ribbons.length = 0;
      this.texts.length = 0;
      this.rings.length = 0;
    }

    spawnBurst(x, y, color, count = 14, speed = 220, size = 3.5) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= MAX_PARTICLES) break;
        const angle = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.75);
        const life = 0.28 + Math.random() * 0.24;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: size * (0.6 + Math.random() * 0.7),
          color,
          life,
          maxLife: life,
        });
      }
    }

    spawnImpactSparks(x, y, dirX, dirY, color, count = 10) {
      const baseAngle = Math.atan2(dirY, dirX);
      for (let i = 0; i < count; i++) {
        if (this.sparks.length >= MAX_SPARKS) break;
        const angle = baseAngle + (Math.random() - 0.5) * 1.4;
        const speed = 260 + Math.random() * 360;
        const life = 0.16 + Math.random() * 0.16;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          width: 1.8 + Math.random() * 1.4,
          life,
          maxLife: life,
        });
      }
    }

    spawnDefeatExplosion(x, y, color, radius = 14) {
      // Core flash
      this.flashes.push({
        x,
        y,
        radius: radius * 1.9,
        color: '#ffffff',
        life: 0.12,
        maxLife: 0.12,
      });
      this.spawnRing(x, y, color, radius * 3.4, 3);
      this.spawnBurst(x, y, color, 18, 310, 4.2);
      this.spawnImpactSparks(x, y, Math.random() - 0.5, Math.random() - 0.5, '#fff5fb', 10);
    }

    spawnDirectionalSlash(x, y, dx, dy, color) {
      this.spawnImpactSparks(x, y, dx, dy, color, 10);
    }

    spawnAfterimage(x, y, radius, color) {
      if (this.afterimages.length >= MAX_AFTERIMAGES) {
        this.afterimages.shift();
      }
      this.afterimages.push({
        x,
        y,
        radius,
        color,
        life: 0.2,
        maxLife: 0.2,
      });
    }

    spawnDashRibbon(x1, y1, x2, y2, color, width = 18) {
      if (this.ribbons.length >= MAX_RIBBONS) {
        this.ribbons.shift();
      }
      this.ribbons.push({
        x1,
        y1,
        x2,
        y2,
        color,
        width,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    spawnRing(x, y, color, maxRadius = 48, lineWidth = 2.5) {
      this.rings.push({
        x,
        y,
        radius: 6,
        maxRadius,
        lineWidth,
        color,
        life: 0.26,
        maxLife: 0.26,
      });
    }

    spawnPerfectFlash(x, y) {
      this.flashes.push({
        x,
        y,
        radius: 34,
        color: '#ffffff',
        life: 0.14,
        maxLife: 0.14,
      });
      this.spawnRing(x, y, '#ffffff', 76, 4);
      this.spawnRing(x, y, '#ff4ecd', 56, 2.5);
      this.spawnBurst(x, y, '#00f5d4', 16, 320, 4);
    }

    spawnSpeedLine(x, y, dirX, dirY, color) {
      const px = -dirY;
      const py = dirX;
      const offset = (Math.random() - 0.5) * 34;
      const sx = x + px * offset;
      const sy = y + py * offset;
      const len = 18 + Math.random() * 18;
      this.slashes.push({
        x1: sx,
        y1: sy,
        x2: sx - dirX * len,
        y2: sy - dirY * len,
        color,
        life: 0.14,
        maxLife: 0.14,
      });
    }

    spawnMilestoneStarburst(x, y, color) {
      this.spawnRing(x, y, '#ffffff', 92, 4);
      this.spawnRing(x, y, color, 68, 3);
      this.spawnBurst(x, y, color, 24, 340, 4.2);
    }

    spawnDefeatShatter(x, y, color, dirX, dirY, radius = 14) {
      const angle = Math.atan2(dirY, dirX);
      const cutLen = radius * 2.6;
      this.slashes.push({
        x1: x - Math.cos(angle) * cutLen,
        y1: y - Math.sin(angle) * cutLen,
        x2: x + Math.cos(angle) * cutLen,
        y2: y + Math.sin(angle) * cutLen,
        color: '#ffffff',
        life: 0.2,
        maxLife: 0.2,
      });

      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const spread = angle + side * (0.65 + Math.random() * 0.9);
        const speed = 130 + Math.random() * 210;
        const life = 0.36 + Math.random() * 0.16;
        this.shards.push({
          x,
          y,
          vx: Math.cos(spread) * speed + dirX * 90,
          vy: Math.sin(spread) * speed + dirY * 90,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 18,
          size: radius * (0.45 + Math.random() * 0.35),
          color,
          life,
          maxLife: life,
        });
      }
    }

    spawnText(x, y, text, color = '#ffffff', scale = 1) {
      this.texts.push({
        x,
        y,
        vy: -48,
        text,
        color,
        scale,
        life: 0.72,
        maxLife: 0.72,
      });
    }

    update(dt) {
      const drag = Math.pow(0.06, dt);
      const sparkDrag = Math.pow(0.04, dt);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= drag;
        p.vy *= drag;
        p.life -= dt;
        if (p.life <= 0) swapPop(this.particles, i);
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= sparkDrag;
        sp.vy *= sparkDrag;
        sp.life -= dt;
        if (sp.life <= 0) swapPop(this.sparks, i);
      }

      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        f.life -= dt;
        if (f.life <= 0) swapPop(this.flashes, i);
      }

      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life -= dt;
        if (a.life <= 0) swapPop(this.afterimages, i);
      }

      for (let i = this.ribbons.length - 1; i >= 0; i--) {
        const rb = this.ribbons[i];
        rb.life -= dt;
        if (rb.life <= 0) swapPop(this.ribbons, i);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const progress = 1 - Math.max(0, r.life / r.maxLife);
        r.radius = 6 + (r.maxRadius - 6) * progress;
        if (r.life <= 0) swapPop(this.rings, i);
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.y += t.vy * dt;
        t.vy *= Math.pow(0.15, dt);
        t.life -= dt;
        if (t.life <= 0) swapPop(this.texts, i);
      }

      for (let i = this.shards.length - 1; i >= 0; i--) {
        const s = this.shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= drag;
        s.vy *= drag;
        s.angle += s.spin * dt;
        s.life -= dt;
        if (s.life <= 0) swapPop(this.shards, i);
      }

      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const sl = this.slashes[i];
        sl.life -= dt;
        if (sl.life <= 0) swapPop(this.slashes, i);
      }
    }

    draw(ctx) {
      // Single additive pass for all glowing VFX (fast, zero shadowBlur overhead)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Dash ribbon trails
      ctx.lineCap = 'round';
      for (let i = 0; i < this.ribbons.length; i++) {
        const rb = this.ribbons[i];
        const ratio = Math.max(0, rb.life / rb.maxLife);
        ctx.globalAlpha = ratio * 0.65;
        ctx.strokeStyle = rb.color;
        ctx.lineWidth = rb.width * ratio;
        ctx.beginPath();
        ctx.moveTo(rb.x1, rb.y1);
        ctx.lineTo(rb.x2, rb.y2);
        ctx.stroke();
      }

      // Afterimages
      for (let i = 0; i < this.afterimages.length; i++) {
        const a = this.afterimages[i];
        const ratio = Math.max(0, a.life / a.maxLife);
        ctx.globalAlpha = ratio * 0.42;
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius * (0.7 + 0.3 * ratio), 0, Math.PI * 2);
        ctx.fill();
      }

      // Explosion flashes
      for (let i = 0; i < this.flashes.length; i++) {
        const f = this.flashes[i];
        const ratio = Math.max(0, f.life / f.maxLife);
        ctx.globalAlpha = ratio * 0.85;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * (0.5 + 0.6 * ratio), 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding rings
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i];
        const ratio = Math.max(0, r.life / r.maxLife);
        ctx.globalAlpha = ratio * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth || 2.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Glowing particles (outer halo + core)
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const ratio = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = ratio * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * ratio, 0, Math.PI * 2);
        ctx.fill();
      }

      // Velocity-stretched impact sparks
      for (let i = 0; i < this.sparks.length; i++) {
        const sp = this.sparks[i];
        const ratio = Math.max(0, sp.life / sp.maxLife);
        ctx.globalAlpha = ratio;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = sp.width * ratio;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 0.032, sp.y - sp.vy * 0.032);
        ctx.stroke();
      }

      // Directional defeat slash lines & speed lines
      for (let i = 0; i < this.slashes.length; i++) {
        const sl = this.slashes[i];
        const ratio = Math.max(0, sl.life / sl.maxLife);
        ctx.globalAlpha = ratio;
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 3.2 * ratio;
        ctx.beginPath();
        ctx.moveTo(sl.x1, sl.y1);
        ctx.lineTo(sl.x2, sl.y2);
        ctx.stroke();
      }

      ctx.restore();

      // Defeat shards (normal alpha pass)
      for (let i = 0; i < this.shards.length; i++) {
        const s = this.shards[i];
        const ratio = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = ratio;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(s.size, 0);
        ctx.lineTo(-s.size * 0.6, -s.size * 0.65);
        ctx.lineTo(-s.size * 0.4, s.size * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Floating combat text
      if (this.texts.length > 0) {
        ctx.save();
        ctx.textAlign = 'center';
        for (let i = 0; i < this.texts.length; i++) {
          const t = this.texts[i];
          const alpha = Math.min(1, Math.max(0, (t.life / t.maxLife) * 1.4));
          ctx.globalAlpha = alpha;
          ctx.font = `800 ${Math.round(14 * t.scale)}px "Cascadia Code", Consolas, monospace`;
          ctx.fillStyle = '#000000';
          ctx.fillText(t.text, t.x + 1, t.y + 1);
          ctx.fillStyle = t.color;
          ctx.fillText(t.text, t.x, t.y);
        }
        ctx.restore();
      }
    }
  }

  window.DashArena.ParticleSystem = ParticleSystem;
})();
