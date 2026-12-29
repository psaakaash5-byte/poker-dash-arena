(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;

  const FRAME_SIZE = 64;

  function createSheet(frameCount, drawFrameFn) {
    const canvas = document.createElement('canvas');
    canvas.width = FRAME_SIZE * frameCount;
    canvas.height = FRAME_SIZE;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < frameCount; i++) {
      ctx.save();
      ctx.translate(i * FRAME_SIZE + FRAME_SIZE / 2, FRAME_SIZE / 2);
      drawFrameFn(ctx, i, frameCount);
      ctx.restore();
    }
    return { canvas, frameCount, frameSize: FRAME_SIZE };
  }

  function buildPlayerSheets() {
    return {
      idle: createSheet(4, (ctx, i) => {
        const bob = Math.sin((i / 4) * Math.PI * 2) * 1.8;
        ctx.translate(0, bob);
        // Vice Cyan aura
        ctx.fillStyle = 'rgba(0, 245, 212, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        // Vice Cyan body
        ctx.fillStyle = '#00f5d4';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-11, -13);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-11, 13);
        ctx.closePath();
        ctx.fill();
        // Inner core
        ctx.fillStyle = '#120824';
        ctx.beginPath();
        ctx.arc(1, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5fb';
        ctx.beginPath();
        ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }),

      run: createSheet(6, (ctx, i) => {
        const phase = (i / 6) * Math.PI * 2;
        const stride = Math.sin(phase) * 5;
        const lean = Math.cos(phase) * 1.2;

        // Animated neon pink thruster/cloak ribbons
        ctx.strokeStyle = '#ff4ecd';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-7, -5);
        ctx.lineTo(-17 - stride * 0.5, -8 + lean);
        ctx.moveTo(-7, 5);
        ctx.lineTo(-17 + stride * 0.5, 8 - lean);
        ctx.stroke();

        // Main running body
        ctx.fillStyle = '#00f5d4';
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(-10, -12 + lean * 0.5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 12 + lean * 0.5);
        ctx.closePath();
        ctx.fill();

        // Core
        ctx.fillStyle = '#fff5fb';
        ctx.beginPath();
        ctx.arc(3, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }),

      dash: createSheet(4, (ctx, i) => {
        const flare = (i % 2 === 0 ? 1 : 0.8);
        // Supersonic gold-white lance silhouette
        ctx.fillStyle = 'rgba(255, 78, 205, 0.4)';
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(-18 * flare, -14);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-18 * flare, 14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(-12, -9);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 9);
        ctx.closePath();
        ctx.fill();
      }),

      damage: createSheet(3, (ctx, i) => {
        const recoil = (2 - i) * 2;
        ctx.translate(-recoil, 0);
        ctx.fillStyle = i % 2 === 0 ? '#e84363' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-12, -13);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 13);
        ctx.closePath();
        ctx.fill();
      }),

      defeat: createSheet(6, (ctx, i) => {
        const p = i / 5;
        ctx.globalAlpha = Math.max(0, 1 - p);
        const spread = p * 18;
        ctx.fillStyle = i < 2 ? '#ffffff' : '#ff4ecd';
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k + p * 1.6;
          const dist = 4 + spread;
          ctx.save();
          ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist);
          ctx.rotate(a + p * 3);
          ctx.fillRect(-4 * (1 - p * 0.5), -2, 8 * (1 - p * 0.5), 4);
          ctx.restore();
        }
      }),
    };
  }

  function drawEnemyShape(ctx, type, color, radius, phase = 0) {
    ctx.fillStyle = color;
    if (type === 'rusher') {
      ctx.beginPath();
      ctx.moveTo(radius + 2 + phase, 0);
      ctx.lineTo(-radius * 0.8, -radius * 0.8);
      ctx.lineTo(-radius * 0.8, radius * 0.8);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'flanker') {
      ctx.beginPath();
      ctx.moveTo(radius + 4, 0);
      ctx.lineTo(-radius * 0.9, -radius * 0.85 - phase);
      ctx.lineTo(-radius * 0.35, 0);
      ctx.lineTo(-radius * 0.9, radius * 0.85 + phase);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'phantom') {
      ctx.rotate(phase * 0.4);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? radius + 2 : radius * 0.45;
        const a = (Math.PI / 4) * i;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (type === 'lancer') {
      ctx.beginPath();
      ctx.moveTo(radius + 5 + phase, 0);
      ctx.lineTo(-radius * 0.85, -radius * 0.65);
      ctx.lineTo(-radius * 0.4, 0);
      ctx.lineTo(-radius * 0.85, radius * 0.65);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'armored') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  function buildEnemySheets(type) {
    const cfg = C.ENEMY_TYPES[type];
    const r = cfg.radius;
    const color = cfg.color;

    return {
      idle: createSheet(4, (ctx, i) => {
        const pulse = Math.sin((i / 4) * Math.PI * 2) * 1.2;
        drawEnemyShape(ctx, type, color, r, pulse);
      }),
      run: createSheet(4, (ctx, i) => {
        const stride = Math.sin((i / 4) * Math.PI * 2) * 2.2;
        drawEnemyShape(ctx, type, color, r, stride);
      }),
      damage: createSheet(3, (ctx, i) => {
        drawEnemyShape(ctx, type, i % 2 === 0 ? '#ffffff' : color, r * 0.95, 0);
      }),
      defeat: createSheet(6, (ctx, i) => {
        const p = i / 5;
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillStyle = i === 0 ? '#ffffff' : color;
        for (let k = 0; k < 5; k++) {
          const a = (Math.PI * 2 * k) / 5 + p * 1.8;
          const dist = 3 + p * 17;
          ctx.save();
          ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist);
          ctx.rotate(a + p * 3.5);
          ctx.fillRect(-3.5 * (1 - p * 0.45), -2, 7 * (1 - p * 0.45), 4);
          ctx.restore();
        }
      }),
    };
  }

  const SpriteBank = {
    initialized: false,
    player: null,
    enemies: {},

    init() {
      if (this.initialized) return;
      this.player = buildPlayerSheets();
      for (const type of Object.keys(C.ENEMY_TYPES)) {
        this.enemies[type] = buildEnemySheets(type);
      }
      this.initialized = true;
    },
  };

  class SpriteAnimator {
    constructor(sheets, fpsMap = {}) {
      this.sheets = sheets;
      this.fpsMap = Object.assign({ idle: 6, run: 14, dash: 24, damage: 18, defeat: 16 }, fpsMap);
      this.state = 'idle';
      this.frameIndex = 0;
      this.timer = 0;
      this.locked = false; // true during non-interruptible one-shots (damage/defeat)
      this.finished = false;
    }

    play(nextState, { forceRestart = false, lock = false } = {}) {
      // Defeat is terminal and never interrupted
      if (this.state === 'defeat' && !forceRestart) return;
      // Locked one-shot (damage) finishes before returning to idle/run unless overridden by dash/defeat
      if (this.locked && nextState !== 'defeat' && nextState !== 'dash' && !forceRestart) return;

      if (this.state === nextState && !forceRestart) return;
      this.state = nextState;
      this.frameIndex = 0;
      this.timer = 0;
      this.locked = lock;
      this.finished = false;
    }

    update(dt, speedScale = 1) {
      const sheet = this.sheets[this.state] || this.sheets.idle;
      const fps = (this.fpsMap[this.state] || 10) * speedScale;
      const frameDuration = 1 / Math.max(1, fps);

      this.timer += dt;
      while (this.timer >= frameDuration) {
        this.timer -= frameDuration;
        if (this.frameIndex + 1 < sheet.frameCount) {
          this.frameIndex += 1;
        } else if (this.locked || this.state === 'defeat') {
          this.finished = true;
          this.locked = false;
        } else {
          this.frameIndex = 0;
        }
      }
    }

    draw(ctx, x, y, angle = 0, scale = 1) {
      const sheet = this.sheets[this.state] || this.sheets.idle;
      const fs = sheet.frameSize;
      const sx = this.frameIndex * fs;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (scale !== 1) ctx.scale(scale, scale);
      ctx.drawImage(sheet.canvas, sx, 0, fs, fs, -fs / 2, -fs / 2, fs, fs);
      ctx.restore();
    }
  }

  window.DashArena.SpriteBank = SpriteBank;
  window.DashArena.SpriteAnimator = SpriteAnimator;
})();
