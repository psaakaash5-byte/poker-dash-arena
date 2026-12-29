(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;

  class IntroSequence {
    constructor() {
      this.active = false;
      this.elapsed = 0;
      this.duration = 3.5;
      this.zoomInEnd = 1.85;
      this.onComplete = null;

      this.arcadeProps = [
        { kind: 'text', label: 'INSERT COIN', x: -240, y: -130, color: '#ffbe3d', z: 0.7 },
        { kind: 'text', label: '1UP', x: 250, y: -145, color: '#2ed573', z: 0.85 },
        { kind: 'text', label: '8-BIT', x: -270, y: 110, color: '#2de2e6', z: 0.9 },
        { kind: 'text', label: 'HIGH SCORE', x: 230, y: 120, color: '#ff2e88', z: 0.75 },
        { kind: 'joystick', x: -145, y: -45, color: '#ff2e88', z: 1.0 },
        { kind: 'crt', x: 155, y: -35, color: '#2de2e6', z: 0.95 },
        { kind: 'pixelHeart', x: -130, y: 95, color: '#ff4757', z: 1.1 },
        { kind: 'pixelStar', x: 145, y: 85, color: '#ffbe3d', z: 1.05 },
      ];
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

      // Synthwave Vice sky background
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#090414');
      sky.addColorStop(0.52, '#220938');
      sky.addColorStop(1, '#090d16');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (t < this.zoomInEnd) {
        // PHASE 1: Zoom-in through retro arcade world
        const p = t / this.zoomInEnd; // 0 -> 1
        const ease = p * p * (3 - 2 * p);
        const zoom = 1.0 + ease * 1.15;

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);

        this.drawSynthSun(ctx, 0, -40, 115);
        this.drawPerspectiveGrid(ctx, W, H, t);

        // Parallax retro arcade props rushing past
        for (const prop of this.arcadeProps) {
          const spread = 1 + ease * 1.35 * prop.z;
          const px = prop.x * spread;
          const py = prop.y * spread;
          const alpha = Math.max(0, 1 - Math.max(0, p - 0.68) * 3.1);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          this.drawArcadeProp(ctx, prop);
          ctx.restore();
        }
        ctx.restore();
      } else {
        // PHASE 2: Dramatic GTA-style snap zoom-out to DASH ARENA logo
        const p2 = Math.min(1, (t - this.zoomInEnd) / 0.65);
        const easeOut = 1 - Math.pow(1 - p2, 3);
        const zoom = 2.75 - easeOut * 1.75; // 2.75 -> 1.0

        // Brief flash at transition
        if (t - this.zoomInEnd < 0.22) {
          const flashAlpha = (1 - (t - this.zoomInEnd) / 0.22) * 0.55;
          ctx.fillStyle = `rgba(255, 46, 136, ${flashAlpha})`;
          ctx.fillRect(0, 0, W, H);
        }

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);

        this.drawSynthSun(ctx, 0, -25, 145);
        this.drawViceLogo(ctx, p2);
        ctx.restore();
      }

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < H; y += 4) {
        ctx.fillRect(0, y, W, 1.5);
      }

      // Fade out into Level 1 at end
      if (t > this.duration - 0.35) {
        const fade = (t - (this.duration - 0.35)) / 0.35;
        ctx.fillStyle = `rgba(9, 13, 22, ${Math.min(1, fade)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Skip hint
      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(238, 244, 255, 0.55)';
      ctx.fillText('PRESS SPACE TO SKIP', W - 24, H - 20);

      ctx.restore();
    }

    drawSynthSun(ctx, cx, cy, r) {
      ctx.save();
      const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
      grad.addColorStop(0, '#ffbe3d');
      grad.addColorStop(0.55, '#ff2e88');
      grad.addColorStop(1, '#7b2cbf');
      ctx.fillStyle = grad;
      ctx.shadowBlur = 30;
      ctx.shadowColor = 'rgba(255, 46, 136, 0.65)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Horizontal retro slices across lower half of sun
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#140624';
      for (let i = 0; i < 5; i++) {
        const sy = cy + 12 + i * (r * 0.16);
        const sh = 3 + i * 2.2;
        ctx.fillRect(cx - r - 2, sy, r * 2 + 4, sh);
      }
      ctx.restore();
    }

    drawPerspectiveGrid(ctx, W, H, t) {
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 226, 230, 0.28)';
      ctx.lineWidth = 1.5;
      const horizonY = 40;
      const bottomY = H / 2 + 40;

      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 22, horizonY);
        ctx.lineTo(i * 115, bottomY);
        ctx.stroke();
      }

      const scroll = (t * 2.2) % 1;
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

    drawArcadeProp(ctx, prop) {
      ctx.strokeStyle = prop.color;
      ctx.fillStyle = prop.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = prop.color;

      if (prop.kind === 'text') {
        ctx.font = '900 18px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(prop.label, 0, 0);
      } else if (prop.kind === 'joystick') {
        // Retro arcade joystick base + stick + ball top
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-22, 6, 44, 16);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(0, -16);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffbe3d';
        ctx.beginPath();
        ctx.arc(14, 14, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.kind === 'crt') {
        // Retro CRT monitor silhouette
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-24, -18, 48, 36);
        ctx.strokeRect(-18, -12, 36, 22);
        ctx.fillRect(-6, 18, 12, 6);
      } else if (prop.kind === 'pixelHeart') {
        const s = 5;
        const pts = [
          [-2, -1], [-1, -2], [0, -1], [1, -2], [2, -1],
          [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
          [-1, 1], [0, 1], [1, 1], [0, 2],
        ];
        for (const [gx, gy] of pts) {
          ctx.fillRect(gx * s - s / 2, gy * s - s / 2, s - 0.5, s - 0.5);
        }
      } else if (prop.kind === 'pixelStar') {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 18 : 7;
          const a = (Math.PI / 4) * i;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    drawViceLogo(ctx, progress) {
      ctx.save();
      ctx.textAlign = 'center';

      // Angled neon frame
      ctx.strokeStyle = '#2de2e6';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#2de2e6';
      ctx.strokeRect(-250, -68, 500, 136);

      // Bold Vice-style title
      const textGrad = ctx.createLinearGradient(0, -35, 0, 30);
      textGrad.addColorStop(0, '#ffffff');
      textGrad.addColorStop(0.45, '#2de2e6');
      textGrad.addColorStop(1, '#ff2e88');

      ctx.font = '900 66px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#090414';
      ctx.fillText('DASH ARENA', 4, 20);

      ctx.shadowColor = '#ff2e88';
      ctx.shadowBlur = 24;
      ctx.fillStyle = textGrad;
      ctx.fillText('DASH ARENA', 0, 16);

      if (progress > 0.45) {
        ctx.shadowBlur = 0;
        ctx.font = '800 13px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = '#ffbe3d';
        ctx.fillText('ARCADE EDITION  •  5 LEVELS', 0, 48);
      }
      ctx.restore();
    }
  }

  window.DashArena.IntroSequence = IntroSequence;
})();
