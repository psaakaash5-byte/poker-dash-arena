(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;
  const Enemy = window.DashArena.Enemy;

  class Arena {
    constructor() {
      this.wave = 1;
      this.waveBannerTimer = 0;
      this.pendingSpawns = [];
      this.spawnInterval = 0.55;
      this.spawnCooldown = 0;
      this.orbs = [];
    }

    reset() {
      this.wave = 1;
      this.waveBannerTimer = 1.6;
      this.pendingSpawns.length = 0;
      this.orbs.length = 0;
      this.queueWave(1);
    }

    queueWave(waveNum) {
      this.wave = waveNum;
      this.waveBannerTimer = 1.8;

      const totalCount = 4 + Math.floor(waveNum * 2.4);
      const list = [];

      for (let i = 0; i < totalCount; i++) {
        const roll = Math.random();
        if (waveNum >= 3 && roll < 0.16) {
          list.push('armored');
        } else if (waveNum >= 2 && roll < 0.38) {
          list.push('lancer');
        } else if (roll < 0.65) {
          list.push('flanker');
        } else {
          list.push('rusher');
        }
      }

      this.pendingSpawns = list;
      this.spawnCooldown = 0.25;
      this.spawnInterval = Math.max(0.24, 0.55 - waveNum * 0.025);
    }

    update(dt, player, enemies, sound) {
      if (this.waveBannerTimer > 0) {
        this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      }

      // Spawn queued enemies at safe distance from player
      if (this.pendingSpawns.length > 0) {
        this.spawnCooldown -= dt;
        if (this.spawnCooldown <= 0) {
          const type = this.pendingSpawns.shift();
          const pos = this.findSafeSpawn(player);
          const waveScale = Math.min(1.45, 1 + (this.wave - 1) * 0.04);
          enemies.push(new Enemy(type, pos.x, pos.y, waveScale));
          this.spawnCooldown = this.spawnInterval;
        }
      } else if (enemies.length === 0) {
        // Wave cleared!
        sound.playWaveClear();
        this.queueWave(this.wave + 1);
      }

      // Update health orbs
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const orb = this.orbs[i];
        orb.life -= dt;
        orb.pulse += dt * 5;
        if (orb.life <= 0) {
          this.orbs.splice(i, 1);
        }
      }
    }

    maybeSpawnHealthOrb(x, y, force = false) {
      if (this.orbs.length >= 3) return;
      if (force || Math.random() < 0.12) {
        this.orbs.push({
          x,
          y,
          radius: 9,
          life: 11,
          pulse: 0,
        });
      }
    }

    findSafeSpawn(player) {
      const pad = C.WALL_PADDING + 34;
      for (let attempt = 0; attempt < 20; attempt++) {
        const x = pad + Math.random() * (C.ARENA_WIDTH - pad * 2);
        const y = pad + Math.random() * (C.ARENA_HEIGHT - pad * 2);
        if (Math.hypot(x - player.x, y - player.y) > 210) {
          return { x, y };
        }
      }
      return {
        x: player.x < C.ARENA_WIDTH / 2 ? C.ARENA_WIDTH - pad : pad,
        y: player.y < C.ARENA_HEIGHT / 2 ? C.ARENA_HEIGHT - pad : pad,
      };
    }

    drawBackground(ctx) {
      ctx.fillStyle = C.COLORS.bg;
      ctx.fillRect(0, 0, C.ARENA_WIDTH, C.ARENA_HEIGHT);

      // Tactical 2D grid
      const cell = 40;
      ctx.lineWidth = 1;
      for (let x = 0; x <= C.ARENA_WIDTH; x += cell) {
        ctx.strokeStyle = x % 160 === 0 ? C.COLORS.gridAccent : C.COLORS.grid;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, C.ARENA_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= C.ARENA_HEIGHT; y += cell) {
        ctx.strokeStyle = y % 160 === 0 ? C.COLORS.gridAccent : C.COLORS.grid;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(C.ARENA_WIDTH, y);
        ctx.stroke();
      }

      // Arena boundary border
      ctx.strokeStyle = 'rgba(45, 226, 230, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        C.WALL_PADDING,
        C.WALL_PADDING,
        C.ARENA_WIDTH - C.WALL_PADDING * 2,
        C.ARENA_HEIGHT - C.WALL_PADDING * 2
      );
    }

    drawOrbs(ctx) {
      for (const orb of this.orbs) {
        const r = orb.radius + Math.sin(orb.pulse) * 1.8;
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = C.COLORS.healthOrb;
        ctx.fillStyle = C.COLORS.healthOrb;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Cross icon inside orb
        ctx.fillStyle = '#07150d';
        ctx.fillRect(orb.x - 1.5, orb.y - 4.5, 3, 9);
        ctx.fillRect(orb.x - 4.5, orb.y - 1.5, 9, 3);
        ctx.restore();
      }
    }

    drawWaveBanner(ctx) {
      if (this.waveBannerTimer <= 0) return;
      const alpha = Math.min(1, this.waveBannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 28px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 16;
      ctx.shadowColor = C.COLORS.player;
      ctx.fillText(`WAVE ${this.wave}`, C.ARENA_WIDTH / 2, 76);
      ctx.restore();
    }
  }

  window.DashArena.Arena = Arena;
})();
