(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;
  const Enemy = window.DashArena.Enemy;

  class Arena {
    constructor() {
      this.level = 1;
      this.levelName = '';
      this.levelSubtitle = '';
      this.speedScale = 1;
      this.levelBannerTimer = 0;
      this.pendingSpawns = [];
      this.spawnInterval = 0.55;
      this.spawnCooldown = 0;
      this.orbs = [];
      this.theme = C.LEVELS[0].theme;
    }

    reset() {
      this.level = 1;
      this.pendingSpawns.length = 0;
      this.orbs.length = 0;
      this.queueLevel(1);
    }

    queueLevel(levelNum) {
      this.level = levelNum;
      this.levelBannerTimer = 2.4;

      const preset = C.LEVELS[levelNum - 1];
      const list = [];

      if (preset) {
        this.levelName = preset.name;
        this.levelSubtitle = preset.subtitle;
        this.speedScale = preset.speedScale;
        this.spawnInterval = preset.spawnInterval;
        this.theme = preset.theme;

        for (const [type, count] of Object.entries(preset.composition)) {
          for (let i = 0; i < count; i++) {
            list.push(type);
          }
        }
      } else {
        // Endless Overdrive (Level 6+)
        const extra = levelNum - C.TOTAL_CAMPAIGN_LEVELS;
        this.levelName = 'ENDLESS OVERDRIVE';
        this.levelSubtitle = `Escalation Tier ${extra}`;
        this.speedScale = Math.min(1.55, 1.28 + extra * 0.05);
        this.spawnInterval = Math.max(0.2, 0.31 - extra * 0.02);
        this.theme = {
          bg: '#080c14',
          grid: 'rgba(0, 210, 211, 0.065)',
          gridAccent: 'rgba(255, 46, 136, 0.18)',
          border: 'rgba(0, 210, 211, 0.6)',
          pattern: 'overdrive',
        };

        const totalCount = 20 + extra * 4;
        for (let i = 0; i < totalCount; i++) {
          const roll = Math.random();
          if (roll < 0.2) list.push('armored');
          else if (roll < 0.42) list.push('lancer');
          else if (roll < 0.62) list.push('phantom');
          else if (roll < 0.82) list.push('flanker');
          else list.push('rusher');
        }
      }

      // Shuffle spawn order for varied pacing
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }

      this.pendingSpawns = list;
      this.spawnCooldown = 0.35;
    }

    getRemainingCount(enemies) {
      return this.pendingSpawns.length + enemies.length;
    }

    update(dt, player, enemies, sound, onLevelComplete) {
      if (this.levelBannerTimer > 0) {
        this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
      }

      if (this.pendingSpawns.length > 0) {
        this.spawnCooldown -= dt;
        if (this.spawnCooldown <= 0) {
          const type = this.pendingSpawns.shift();
          const pos = this.findSafeSpawn(player);
          enemies.push(new Enemy(type, pos.x, pos.y, this.speedScale));
          this.spawnCooldown = this.spawnInterval;
        }
      } else if (enemies.length === 0) {
        sound.playWaveClear();
        if (onLevelComplete) {
          onLevelComplete(this.level);
        }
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
      if (force || Math.random() < 0.14) {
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
        if (Math.hypot(x - player.x, y - player.y) > 220) {
          return { x, y };
        }
      }
      return {
        x: player.x < C.ARENA_WIDTH / 2 ? C.ARENA_WIDTH - pad : pad,
        y: player.y < C.ARENA_HEIGHT / 2 ? C.ARENA_HEIGHT - pad : pad,
      };
    }

    drawBackground(ctx) {
      const theme = this.theme || C.LEVELS[0].theme;
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, C.ARENA_WIDTH, C.ARENA_HEIGHT);

      const cell = theme.pattern === 'heavy' ? 56 : 40;
      ctx.lineWidth = theme.pattern === 'heavy' ? 1.5 : 1;

      for (let x = 0; x <= C.ARENA_WIDTH; x += cell) {
        ctx.strokeStyle = x % (cell * 4) === 0 ? theme.gridAccent : theme.grid;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, C.ARENA_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= C.ARENA_HEIGHT; y += cell) {
        ctx.strokeStyle = y % (cell * 4) === 0 ? theme.gridAccent : theme.grid;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(C.ARENA_WIDTH, y);
        ctx.stroke();
      }

      // Level-specific geometric accents
      if (theme.pattern === 'diamond') {
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 1;
        const step = 120;
        for (let x = -C.ARENA_HEIGHT; x < C.ARENA_WIDTH + C.ARENA_HEIGHT; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + C.ARENA_HEIGHT, C.ARENA_HEIGHT);
          ctx.stroke();
        }
      } else if (theme.pattern === 'cross') {
        ctx.strokeStyle = theme.gridAccent;
        ctx.lineWidth = 1.2;
        for (let x = 160; x < C.ARENA_WIDTH; x += 160) {
          for (let y = 160; y < C.ARENA_HEIGHT; y += 160) {
            ctx.beginPath();
            ctx.moveTo(x - 8, y);
            ctx.lineTo(x + 8, y);
            ctx.moveTo(x, y - 8);
            ctx.lineTo(x, y + 8);
            ctx.stroke();
          }
        }
      } else if (theme.pattern === 'overdrive') {
        ctx.strokeStyle = theme.gridAccent;
        ctx.lineWidth = 1.5;
        for (const r of [120, 240, 360]) {
          ctx.beginPath();
          ctx.arc(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Arena perimeter border
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = theme.pattern === 'heavy' || theme.pattern === 'overdrive' ? 3 : 2;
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

        ctx.fillStyle = '#07150d';
        ctx.fillRect(orb.x - 1.5, orb.y - 4.5, 3, 9);
        ctx.fillRect(orb.x - 4.5, orb.y - 1.5, 9, 3);
        ctx.restore();
      }
    }

    drawLevelBanner(ctx) {
      if (this.levelBannerTimer <= 0) return;
      const alpha = Math.min(1, this.levelBannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';

      ctx.font = '800 28px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 16;
      ctx.shadowColor = C.COLORS.player;
      const label =
        this.level <= C.TOTAL_CAMPAIGN_LEVELS
          ? `LEVEL ${this.level} / ${C.TOTAL_CAMPAIGN_LEVELS} — ${this.levelName}`
          : `LEVEL ${this.level} — ${this.levelName}`;
      ctx.fillText(label, C.ARENA_WIDTH / 2, 74);

      if (this.levelSubtitle) {
        ctx.shadowBlur = 0;
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillStyle = '#8ea3c7';
        ctx.fillText(this.levelSubtitle, C.ARENA_WIDTH / 2, 98);
      }
      ctx.restore();
    }
  }

  window.DashArena.Arena = Arena;
})();
