(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;

  class IntroSequence {
    constructor() {
      this.active = false;
      this.elapsed = 0;
      this.duration = 5.4;
      this.zoomInEnd = 2.95;
      this.onComplete = null;

      this.arcadeProps = [
        { kind: 'card', rank: 'A', suit: '♠', red: false, x: -210, y: -115, rot: -0.18, z: 0.85 },
        { kind: 'card', rank: 'K', suit: '♥', red: true, x: 215, y: -110, rot: 0.16, z: 0.9 },
        { kind: 'card', rank: 'Q', suit: '♦', red: true, x: -225, y: 115, rot: 0.14, z: 0.95 },
        { kind: 'card', rank: 'J', suit: '♣', red: false, x: 225, y: 110, rot: -0.15, z: 0.88 },
        { kind: 'chip', x: -120, y: 40, color: '#d4af37', z: 1.05 },
        { kind: 'chip', x: 130, y: -45, color: '#e84363', z: 1.0 },
        { kind: 'joystick', x: -135, y: -65, color: '#f5d061', z: 1.08 },
        { kind: 'crt', x: 145, y: 65, color: '#d4af37', z: 1.02 },
        { kind: 'text', label: 'INSERT COIN', x: 0, y: -165, color: '#f5d061', z: 0.72 },
        { kind: 'text', label: 'HIGH ROLLER', x: 0, y: 165, color: '#e84363', z: 0.78 },
      ];

      this.sparkles = Array.from({ length: 28 }, () => ({
        x: (Math.random() - 0.5) * 900,
        y: (Math.random() - 0.5) * 540,
        size: 1.5 + Math.random() * 2.5,
        speed: 0.6 + Math.random() * 1.2,
      }));
    }

    start(onComplete) {
      this.active = true;
      this.elapsed = 0;
      this.onComplete = onComplete;
    }

    skip() {
      if (!this.active) return;
      this.active = false;
      if (this.onComplete) this.onComplete();
    }

    update(dt) {
      if (!this.active) return;
      this.elapsed += dt;
      if (this.elapsed >= this.duration) {
        this.active = false;
        if (this.onComplete) this.onComplete();
      }
    }

    draw(ctx) {
      if (!this.active) return;
      const W = C.ARENA_WIDTH;
      const H = C.ARENA_HEIGHT;
      const t = this.elapsed;

      ctx.save();

      // GTA 6 / Vice City Twilight Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0b041c');
      sky.addColorStop(0.46, '#2d104a');
      sky.addColorStop(0.75, '#591752');
      sky.addColorStop(1, '#0c081c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (t < this.zoomInEnd) {
        // PHASE 1: Smooth Zoom-In through Poker & Retro Arcade world
        const p = t / this.zoomInEnd;
        const ease = p * p * (3 - 2 * p);
        const zoom = 1.0 + ease * 1.25;

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);

        this.drawGoldSun(ctx, 0, -40, 125);
        this.drawPerspectiveGrid(ctx, W, H, t);
        this.drawSparkles(ctx, t);

        for (const prop of this.arcadeProps) {
          const spread = 1 + ease * 1.45 * prop.z;
          const px = prop.x * spread;
          const py = prop.y * spread;
          const alpha = Math.max(0, 1 - Math.max(0, p - 0.72) * 3.5);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          if (prop.rot) ctx.rotate(prop.rot + ease * 0.18 * (prop.rot > 0 ? 1 : -1));
          this.drawArcadeProp(ctx, prop);
          ctx.restore();
        }
        ctx.restore();
      } else {
        // PHASE 2: Dramatic GTA-style Snap Zoom-Out to Black & Gold DASH ARENA Logo
        const p2 = Math.min(1, (t - this.zoomInEnd) / 0.78);
        const easeOut = 1 - Math.pow(1 - p2, 3);
        const zoom = 2.85 - easeOut * 1.85;

        if (t - this.zoomInEnd < 0.28) {
          const flashAlpha = (1 - (t - this.zoomInEnd) / 0.28) * 0.55;
          ctx.fillStyle = `rgba(255, 78, 205, ${flashAlpha})`;
          ctx.fillRect(0, 0, W, H);
        }

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);

        this.drawGoldSun(ctx, 0, -20, 155);
        this.drawSparkles(ctx, t);
        this.drawLuxuryLogo(ctx, p2);
        ctx.restore();
      }

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < H; y += 4) {
        ctx.fillRect(0, y, W, 1.5);
      }

      // Fade out into Level 1
      if (t > this.duration - 0.4) {
        const fade = (t - (this.duration - 0.4)) / 0.4;
        ctx.fillStyle = `rgba(6, 6, 8, ${Math.min(1, fade)})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(245, 208, 97, 0.65)';
      ctx.fillText('PRESS SPACE TO SKIP', W - 24, H - 20);

      ctx.restore();
    }

    drawGoldSun(ctx, cx, cy, r) {
      ctx.save();
      const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
      grad.addColorStop(0, '#ffe39f');
      grad.addColorStop(0.45, '#ff7b54');
      grad.addColorStop(0.85, '#ff4ecd');
      grad.addColorStop(1, '#7b2cbf');
      ctx.fillStyle = grad;
      ctx.shadowBlur = 36;
      ctx.shadowColor = 'rgba(255, 78, 205, 0.65)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#2d104a';
      for (let i = 0; i < 5; i++) {
        const sy = cy + 12 + i * (r * 0.16);
        const sh = 3 + i * 2.2;
        ctx.fillRect(cx - r - 2, sy, r * 2 + 4, sh);
      }
      ctx.restore();
    }

    drawPerspectiveGrid(ctx, W, H, t) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.32)';
      ctx.lineWidth = 1.4;
      const horizonY = 44;
      const bottomY = H / 2 + 40;

      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 22, horizonY);
        ctx.lineTo(i * 115, bottomY);
        ctx.stroke();
      }

      const scroll = (t * 2.0) % 1;
      for (let i = 0; i < 8; i++) {
        const frac = Math.pow((i + scroll) / 8, 1.8);
        const y = horizonY + frac * (bottomY - horizonY);
        ctx.beginPath();
        ctx.moveTo(-W / 2, y);
        ctx.lineTo(W / 2, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawSparkles(ctx, t) {
      ctx.save();
      for (const s of this.sparkles) {
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5 * s.speed + s.x));
        ctx.globalAlpha = pulse * 0.7;
        ctx.fillStyle = '#f5d061';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawArcadeProp(ctx, prop) {
      if (prop.kind === 'card') {
        const w = 52;
        const h = 74;
        ctx.fillStyle = '#0c0b0e';
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 14;
        ctx.shadowColor = 'rgba(212, 175, 55, 0.45)';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeRect(-w / 2, -h / 2, w, h);

        ctx.shadowBlur = 0;
        ctx.fillStyle = prop.red ? '#e84363' : '#f5d061';
        ctx.font = '800 13px "Cascadia Code", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(prop.rank, -w / 2 + 6, -h / 2 + 16);

        ctx.font = '900 26px "Segoe UI", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prop.suit, 0, 2);
        return;
      }

      if (prop.kind === 'chip') {
        ctx.strokeStyle = prop.color;
        ctx.fillStyle = '#0d0c10';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 12;
        ctx.shadowColor = prop.color;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }

      ctx.strokeStyle = prop.color;
      ctx.fillStyle = prop.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = prop.color;

      if (prop.kind === 'text') {
        ctx.font = '900 18px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(prop.label, 0, 0);
      } else if (prop.kind === 'joystick') {
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-22, 6, 44, 16);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(0, -16);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -20, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.kind === 'crt') {
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-24, -18, 48, 36);
        ctx.strokeRect(-18, -12, 36, 22);
        ctx.fillRect(-6, 18, 12, 6);
      }
    }

    drawLuxuryLogo(ctx, progress) {
      ctx.save();
      ctx.textAlign = 'center';

      // GTA 6 Vice Neon Frame
      ctx.fillStyle = 'rgba(14, 7, 28, 0.85)';
      ctx.fillRect(-275, -82, 550, 164);

      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 26;
      ctx.shadowColor = 'rgba(0, 245, 212, 0.65)';
      ctx.strokeRect(-275, -82, 550, 164);

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 78, 205, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-265, -72, 530, 144);

      // Vice Sunset Gradient Title
      const textGrad = ctx.createLinearGradient(0, -35, 0, 30);
      textGrad.addColorStop(0, '#fff5fb');
      textGrad.addColorStop(0.42, '#00f5d4');
      textGrad.addColorStop(0.75, '#ff4ecd');
      textGrad.addColorStop(1, '#ff9a52');

      ctx.font = '900 64px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#0a0414';
      ctx.fillText('DASH ARENA', 4, 18);

      ctx.shadowColor = 'rgba(255, 78, 205, 0.7)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = textGrad;
      ctx.fillText('DASH ARENA', 0, 14);

      if (progress > 0.35) {
        ctx.shadowBlur = 0;
        ctx.font = '800 14px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = '#ff9a52';
        ctx.fillText('♠  ♥  LEONIDA VICE EDITION  ♦  ♣', 0, 50);
      }
      ctx.restore();
    }
  }

  window.DashArena.IntroSequence = IntroSequence;
})();
