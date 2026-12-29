(function () {
  'use strict';

  window.DashArena = window.DashArena || {};

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.afterimages = [];
      this.ribbons = [];
      this.texts = [];
      this.rings = [];
    }

    clear() {
      this.particles.length = 0;
      this.afterimages.length = 0;
      this.ribbons.length = 0;
      this.texts.length = 0;
      this.rings.length = 0;
    }

    spawnBurst(x, y, color, count = 14, speed = 220, size = 3.5) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: size * (0.6 + Math.random() * 0.7),
          color,
          life: 0.28 + Math.random() * 0.24,
          maxLife: 0.52,
        });
      }
    }

    spawnDirectionalSlash(x, y, dx, dy, color) {
      const baseAngle = Math.atan2(dy, dx);
      for (let i = 0; i < 10; i++) {
        const spread = (Math.random() - 0.5) * 1.1;
        const angle = baseAngle + spread;
        const mag = 180 + Math.random() * 260;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: 3 + Math.random() * 2.5,
          color,
          life: 0.2 + Math.random() * 0.16,
          maxLife: 0.36,
        });
      }
    }

    spawnAfterimage(x, y, radius, color) {
      this.afterimages.push({
        x,
        y,
        radius,
        color,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    spawnDashRibbon(x1, y1, x2, y2, color, width = 18) {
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
      this.spawnRing(x, y, '#ffffff', 72, 4);
      this.spawnRing(x, y, '#ffbe3d', 52, 2.5);
      this.spawnBurst(x, y, '#ffbe3d', 16, 300, 3.8);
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
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.06, dt);
        p.vy *= Math.pow(0.06, dt);
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life -= dt;
        if (a.life <= 0) this.afterimages.splice(i, 1);
      }

      for (let i = this.ribbons.length - 1; i >= 0; i--) {
        const rb = this.ribbons[i];
        rb.life -= dt;
        if (rb.life <= 0) this.ribbons.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const progress = 1 - Math.max(0, r.life / r.maxLife);
        r.radius = 6 + (r.maxRadius - 6) * progress;
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.y += t.vy * dt;
        t.vy *= Math.pow(0.15, dt);
        t.life -= dt;
        if (t.life <= 0) this.texts.splice(i, 1);
      }
    }

    draw(ctx) {
      // Continuous dash ribbon streaks
      for (const rb of this.ribbons) {
        const ratio = Math.max(0, rb.life / rb.maxLife);
        ctx.save();
        ctx.globalAlpha = ratio * 0.55;
        ctx.strokeStyle = rb.color;
        ctx.lineCap = 'round';
        ctx.lineWidth = rb.width * ratio;
        ctx.shadowBlur = 14;
        ctx.shadowColor = rb.color;
        ctx.beginPath();
        ctx.moveTo(rb.x1, rb.y1);
        ctx.lineTo(rb.x2, rb.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Afterimages
      for (const a of this.afterimages) {
        const alpha = Math.max(0, a.life / a.maxLife) * 0.48;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius * (0.75 + 0.25 * (a.life / a.maxLife)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Expanding rings
      for (const r of this.rings) {
        const alpha = Math.max(0, r.life / r.maxLife) * 0.8;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth || 2.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating combat text
      for (const t of this.texts) {
        const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `800 ${Math.round(14 * t.scale)}px "Cascadia Code", Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(t.text, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }
    }
  }

  window.DashArena.ParticleSystem = ParticleSystem;
})();
