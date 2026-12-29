(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;

  class IntroSequence {
    constructor() {
      this.active = false;
      this.elapsed = 0;
      this.duration = 6.2;
      this.zoomInEnd = 3.4;
      this.onComplete = null;

      this.arcadeProps = [
        { kind: 'card', rank: 'A', suit: '♠', red: false, x: -215, y: -115, rot: -0.18, z: 0.85 },
        { kind: 'card', rank: 'K', suit: '♥', red: true, x: 220, y: -110, rot: 0.16, z: 0.9 },
        { kind: 'card', rank: 'Q', suit: '♦', red: true, x: -235, y: 105, rot: 0.14, z: 0.95 },
        { kind: 'card', rank: 'J', suit: '♣', red: false, x: 235, y: 100, rot: -0.15, z: 0.88 },
        { kind: 'chip', x: -125, y: 42, color: '#00f5d4', z: 1.05 },
        { kind: 'chip', x: 135, y: -42, color: '#ff4ecd', z: 1.0 },
        { kind: 'joystick', x: -145, y: -58, color: '#ffe39f', z: 1.08 },
        { kind: 'crt', x: 155, y: 58, color: '#00f5d4', z: 1.02 },
        { kind: 'text', label: 'LEONIDA', x: -195, y: -165, color: '#ff4ecd', z: 0.72 },
        { kind: 'text', label: 'VICE NIGHTS', x: 195, y: -165, color: '#00f5d4', z: 0.75 },
        { kind: 'text', label: 'INSERT COIN', x: 0, y: -175, color: '#ffe39f', z: 0.7 },
        { kind: 'text', label: 'HIGH ROLLER', x: 0, y: 165, color: '#ff7b54', z: 0.78 },
      ];

      this.skyline = [
        { x: -340, w: 38, h: 95 },
        { x: -295, w: 46, h: 135 },
        { x: -242, w: 34, h: 82 },
        { x: -200, w: 52, h: 158 },
        { x: -140, w: 42, h: 112 },
        { x: 96, w: 44, h: 118 },
        { x: 146, w: 54, h: 162 },
        { x: 208, w: 36, h: 92 },
        { x: 252, w: 48, h: 138 },
        { x: 306, w: 38, h: 98 },
      ];

      this.sparkles = Array.from({ length: 36 }, () => ({
        x: (Math.random() - 0.5) * 980,
        y: (Math.random() - 0.5) * 560,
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

      // GTA 6 / Leonida Sunset Gradient Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0a041a');
      sky.addColorStop(0.42, '#2d104a');
      sky.addColorStop(0.7, '#751c5b');
      sky.addColorStop(0.86, '#ff7b54');
      sky.addColorStop(1, '#0c081c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (t < this.zoomInEnd) {
        // PHASE 1: GTA 6 Trailer Zoom-In over Vice City Boulevard & Retro Arcade Elements
        const p = t / this.zoomInEnd;
        const ease = p * p * (3 - 2 * p);
        const zoom = 1.0 + ease * 1.32;

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);

        this.drawViceSun(ctx, 0, -44, 132);
        this.drawChopperAndBirds(ctx, t);
        this.drawViceSkyline(ctx, 42);
        this.drawViceBoulevard(ctx, W, H, t);
        this.drawForegroundPalms(ctx, W, H, ease);
        this.drawSparkles(ctx, t);

        for (const prop of this.arcadeProps) {
          const spread = 1 + ease * 1.48 * prop.z;
          const px = prop.x * spread;
          const py = prop.y * spread;
          const alpha = Math.max(0, 1 - Math.max(0, p - 0.74) * 3.8);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          if (prop.rot) ctx.rotate(prop.rot + ease * 0.2 * (prop.rot > 0 ? 1 : -1));
          this.drawArcadeProp(ctx, prop);
          ctx.restore();
        }
        ctx.restore();
      } else {
        // PHASE 2: Dramatic GTA 6 Snap Zoom-Out to DASH ARENA Emblem
        const p2 = Math.min(1, (t - this.zoomInEnd) / 0.82);
        const easeOut = 1 - Math.pow(1 - p2, 3);
        const zoom = 2.95 - easeOut * 1.95;

        if (t - this.zoomInEnd < 0.28) {
          const flashAlpha = (1 - (t - this.zoomInEnd) / 0.28) * 0.6;
          ctx.fillStyle = `rgba(255, 78, 205, ${flashAlpha})`;
          ctx.fillRect(0, 0, W, H);
        }

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);

        this.drawViceSun(ctx, 0, -18, 165);
        this.drawViceSkyline(ctx, 88);
        this.drawSparkles(ctx, t);
        this.drawGTA6Logo(ctx, p2);
        ctx.restore();
      }

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      for (let y = 0; y < H; y += 4) {
        ctx.fillRect(0, y, W, 1.5);
      }

      // GTA 6 Cinematic Widescreen Letterbox Bars
      ctx.fillStyle = '#040208';
      ctx.fillRect(0, 0, W, 42);
      ctx.fillRect(0, H - 42, W, 42);

      // Fade out into Level 1
      if (t > this.duration - 0.42) {
        const fade = (t - (this.duration - 0.42)) / 0.42;
        ctx.fillStyle = `rgba(12, 8, 28, ${Math.min(1, fade)})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(0, 245, 212, 0.78)';
      ctx.fillText('PRESS SPACE TO SKIP', W - 24, H - 16);

      ctx.restore();
    }

    drawViceSun(ctx, cx, cy, r) {
      ctx.save();
      const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
      grad.addColorStop(0, '#ffe39f');
      grad.addColorStop(0.45, '#ff7b54');
      grad.addColorStop(0.85, '#ff4ecd');
      grad.addColorStop(1, '#7b2cbf');
      ctx.fillStyle = grad;
      ctx.shadowBlur = 38;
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

    drawViceSkyline(ctx, horizonY) {
      ctx.save();
      ctx.fillStyle = '#0d061c';
      for (const b of this.skyline) {
        ctx.fillRect(b.x, horizonY - b.h, b.w, b.h);
        // Neon roof trim & lit skyscraper windows
        ctx.fillStyle = 'rgba(0, 245, 212, 0.35)';
        ctx.fillRect(b.x, horizonY - b.h, b.w, 2);
        ctx.fillStyle = 'rgba(255, 78, 205, 0.25)';
        for (let wy = horizonY - b.h + 10; wy < horizonY - 12; wy += 12) {
          for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 10) {
            if ((wx + wy) % 3 !== 0) {
              ctx.fillRect(wx, wy, 4, 5);
            }
          }
        }
        ctx.fillStyle = '#0d061c';
      }
      ctx.restore();
    }

    drawChopperAndBirds(ctx, t) {
      ctx.save();
      // Distant police chopper silhouette with sweeping spotlight
      const cx = -210 + t * 55;
      const cy = -125 + Math.sin(t * 2) * 5;
      ctx.fillStyle = '#0a0414';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 26, cy - 2, 16, 3);
      ctx.fillRect(cx - 16, cy - 9, 32, 2); // Rotor

      // Spotlight cone
      ctx.fillStyle = 'rgba(0, 245, 212, 0.08)';
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy + 4);
      ctx.lineTo(cx - 28, cy + 165);
      ctx.lineTo(cx + 45, cy + 165);
      ctx.closePath();
      ctx.fill();

      // Flock of silhouettes crossing the sun
      ctx.strokeStyle = '#140624';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const bx = 40 + i * 22 - t * 18;
        const by = -70 + i * 9 + Math.sin(t * 6 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(bx - 6, by + 2);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 6, by + 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawViceBoulevard(ctx, W, H, t) {
      ctx.save();
      const horizonY = 42;
      const bottomY = H / 2 + 45;

      // Dark asphalt horizon
      ctx.fillStyle = 'rgba(10, 5, 22, 0.85)';
      ctx.fillRect(-W / 2, horizonY, W, bottomY - horizonY);

      // Perspective neon grid & highway lanes
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.34)';
      ctx.lineWidth = 1.5;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 22, horizonY);
        ctx.lineTo(i * 118, bottomY);
        ctx.stroke();
      }

      const scroll = (t * 2.4) % 1;
      for (let i = 0; i < 9; i++) {
        const frac = Math.pow((i + scroll) / 9, 1.85);
        const y = horizonY + frac * (bottomY - horizonY);
        ctx.beginPath();
        ctx.moveTo(-W / 2, y);
        ctx.lineTo(W / 2, y);
        ctx.stroke();
      }

      // Vice sports-car tail-light streaks racing down the center lane
      const carProgress = (t * 1.15) % 1;
      const cy = horizonY + Math.pow(carProgress, 1.9) * (bottomY - horizonY);
      const cw = 6 + carProgress * 34;
      ctx.fillStyle = '#ff2e88';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#ff2e88';
      ctx.fillRect(-cw, cy, 8 + carProgress * 8, 3);
      ctx.fillRect(cw - 8, cy, 8 + carProgress * 8, 3);
      ctx.restore();
    }

    drawForegroundPalms(ctx, W, H, ease) {
      const drawPalmTree = (x, dir) => {
        ctx.save();
        ctx.translate(x, H / 2 + 20);
        ctx.strokeStyle = '#070310';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * 24, -130, dir * 48, -220);
        ctx.stroke();

        ctx.translate(dir * 48, -220);
        ctx.lineWidth = 4;
        for (let i = 0; i < 6; i++) {
          const a = -2.5 + i * 0.9;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(Math.cos(a) * 42, Math.sin(a) * 20, Math.cos(a) * 78, Math.sin(a) * 58);
          ctx.stroke();
        }
        ctx.restore();
      };

      const spread = ease * 90;
      drawPalmTree(-W / 2 + 45 - spread, 1);
      drawPalmTree(W / 2 - 45 + spread, -1);
    }

    drawSparkles(ctx, t) {
      ctx.save();
      for (const s of this.sparkles) {
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5 * s.speed + s.x));
        ctx.globalAlpha = pulse * 0.72;
        ctx.fillStyle = s.speed > 1.2 ? '#00f5d4' : '#ff4ecd';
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
        ctx.fillStyle = '#120824';
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 14;
        ctx.shadowColor = 'rgba(0, 245, 212, 0.5)';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeRect(-w / 2, -h / 2, w, h);

        ctx.shadowBlur = 0;
        ctx.fillStyle = prop.red ? '#ff4ecd' : '#00f5d4';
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
        ctx.fillStyle = '#120824';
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

    drawGTA6Logo(ctx, progress) {
      ctx.save();
      ctx.textAlign = 'center';

      // Giant translucent GTA 6 backdrop numeral/emblem ("VI")
      ctx.font = '900 175px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255, 78, 205, 0.22)';
      ctx.fillText('VI', 0, 56);

      // Vice Neon Frame
      ctx.fillStyle = 'rgba(14, 7, 28, 0.78)';
      ctx.fillRect(-285, -82, 570, 164);

      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 26;
      ctx.shadowColor = 'rgba(0, 245, 212, 0.65)';
      ctx.strokeRect(-285, -82, 570, 164);

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 78, 205, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-275, -72, 550, 144);

      // Vice Sunset Gradient Title
      const textGrad = ctx.createLinearGradient(0, -35, 0, 30);
      textGrad.addColorStop(0, '#fff5fb');
      textGrad.addColorStop(0.42, '#00f5d4');
      textGrad.addColorStop(0.75, '#ff4ecd');
      textGrad.addColorStop(1, '#ff9a52');

      ctx.font = '900 64px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#0a0414';
      ctx.fillText('DASH ARENA', 4, 18);

      ctx.shadowColor = 'rgba(255, 78, 205, 0.75)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = textGrad;
      ctx.fillText('DASH ARENA', 0, 14);

      if (progress > 0.35) {
        ctx.shadowBlur = 0;
        ctx.font = '800 14px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = '#ff9a52';
        ctx.fillText('♠  ♥  LEONIDA COLOSSEUM  •  VICE EDITION  ♦  ♣', 0, 50);
      }
      ctx.restore();
    }
  }

  window.DashArena.IntroSequence = IntroSequence;
})();
