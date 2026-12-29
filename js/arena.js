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
      this.obstacles = [];
      this.pulses = [];
      this.theme = C.LEVELS[0].theme;
      this.bgCache = document.createElement('canvas');
      this.bgCache.width = C.ARENA_WIDTH;
      this.bgCache.height = C.ARENA_HEIGHT;
      this.bgDirty = true;
    }

    reset() {
      this.level = 1;
      this.pendingSpawns.length = 0;
      this.orbs.length = 0;
      this.pulses.length = 0;
      this.queueLevel(1);
    }

    triggerPulse(x, y, color, maxRadius = 420) {
      if (this.pulses.length >= 6) {
        this.pulses.shift();
      }
      this.pulses.push({
        x,
        y,
        radius: 16,
        maxRadius,
        color,
        life: 0.55,
        maxLife: 0.55,
      });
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
        this.obstacles = (preset.obstacles || []).map((o) => ({ ...o }));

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
        this.obstacles = (C.LEVELS[4].obstacles || []).map((o) => ({ ...o }));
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
      this.bgDirty = true;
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

      // Update arena pulse waves
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.life -= dt;
        const progress = 1 - Math.max(0, p.life / p.maxLife);
        p.radius = 16 + (p.maxRadius - 16) * (1 - Math.pow(1 - progress, 2));
        if (p.life <= 0) {
          this.pulses.splice(i, 1);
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
      for (let attempt = 0; attempt < 25; attempt++) {
        const x = pad + Math.random() * (C.ARENA_WIDTH - pad * 2);
        const y = pad + Math.random() * (C.ARENA_HEIGHT - pad * 2);
        const farFromPlayer = Math.hypot(x - player.x, y - player.y) > 220;
        const clearOfObstacles = !this.obstacles.some(
          (o) => x > o.x - 28 && x < o.x + o.w + 28 && y > o.y - 28 && y < o.y + o.h + 28
        );
        if (farFromPlayer && clearOfObstacles) {
          return { x, y };
        }
      }
      return {
        x: player.x < C.ARENA_WIDTH / 2 ? C.ARENA_WIDTH - pad : pad,
        y: player.y < C.ARENA_HEIGHT / 2 ? C.ARENA_HEIGHT - pad : pad,
      };
    }

    resolveCircleObstacle(entity) {
      for (const o of this.obstacles) {
        const closestX = Math.max(o.x, Math.min(entity.x, o.x + o.w));
        const closestY = Math.max(o.y, Math.min(entity.y, o.y + o.h));
        const dx = entity.x - closestX;
        const dy = entity.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < entity.radius * entity.radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = entity.radius - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
          } else {
            // Inside rect fallback: push out along shortest axis
            const left = Math.abs(entity.x - o.x);
            const right = Math.abs(o.x + o.w - entity.x);
            const top = Math.abs(entity.y - o.y);
            const bottom = Math.abs(o.y + o.h - entity.y);
            const minSide = Math.min(left, right, top, bottom);
            if (minSide === left) entity.x = o.x - entity.radius;
            else if (minSide === right) entity.x = o.x + o.w + entity.radius;
            else if (minSide === top) entity.y = o.y - entity.radius;
            else entity.y = o.y + o.h + entity.radius;
          }
        }
      }
    }

    drawObstacles(ctx) {
      if (this.obstacles.length === 0) return;
      const theme = this.theme || C.LEVELS[0].theme;

      for (const o of this.obstacles) {
        ctx.save();
        // Dark obsidian core
        ctx.fillStyle = '#0b0a0d';
        ctx.fillRect(o.x, o.y, o.w, o.h);

        // Subtle gold inner trim
        ctx.fillStyle = theme.grid;
        ctx.fillRect(o.x + 4, o.y + 4, o.w - 8, o.h - 8);

        // Poker suit emblem in obstacle center
        if (theme.suit) {
          ctx.font = '700 16px "Segoe UI", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = theme.border;
          ctx.fillText(theme.suit, o.x + o.w / 2, o.y + o.h / 2);
        }

        // Neon gold border
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = theme.border;
        ctx.strokeRect(o.x, o.y, o.w, o.h);
        ctx.restore();
      }
    }

    rebuildBackgroundCache() {
      const bctx = this.bgCache.getContext('2d');
      const theme = this.theme || C.LEVELS[0].theme;
      bctx.fillStyle = theme.bg;
      bctx.fillRect(0, 0, C.ARENA_WIDTH, C.ARENA_HEIGHT);

      const cell = theme.pattern === 'heavy' ? 56 : 40;
      bctx.lineWidth = theme.pattern === 'heavy' ? 1.5 : 1;

      for (let x = 0; x <= C.ARENA_WIDTH; x += cell) {
        bctx.strokeStyle = x % (cell * 4) === 0 ? theme.gridAccent : theme.grid;
        bctx.beginPath();
        bctx.moveTo(x, 0);
        bctx.lineTo(x, C.ARENA_HEIGHT);
        bctx.stroke();
      }
      for (let y = 0; y <= C.ARENA_HEIGHT; y += cell) {
        bctx.strokeStyle = y % (cell * 4) === 0 ? theme.gridAccent : theme.grid;
        bctx.beginPath();
        bctx.moveTo(0, y);
        bctx.lineTo(C.ARENA_WIDTH, y);
        bctx.stroke();
      }

      // Level-specific geometric accents
      if (theme.pattern === 'diamond') {
        bctx.strokeStyle = theme.grid;
        bctx.lineWidth = 1;
        const step = 120;
        for (let x = -C.ARENA_HEIGHT; x < C.ARENA_WIDTH + C.ARENA_HEIGHT; x += step) {
          bctx.beginPath();
          bctx.moveTo(x, 0);
          bctx.lineTo(x + C.ARENA_HEIGHT, C.ARENA_HEIGHT);
          bctx.stroke();
        }
      } else if (theme.pattern === 'cross') {
        bctx.strokeStyle = theme.gridAccent;
        bctx.lineWidth = 1.2;
        for (let x = 160; x < C.ARENA_WIDTH; x += 160) {
          for (let y = 160; y < C.ARENA_HEIGHT; y += 160) {
            bctx.beginPath();
            bctx.moveTo(x - 8, y);
            bctx.lineTo(x + 8, y);
            bctx.moveTo(x, y - 8);
            bctx.lineTo(x, y + 8);
            bctx.stroke();
          }
        }
      } else if (theme.pattern === 'overdrive') {
        bctx.strokeStyle = theme.gridAccent;
        bctx.lineWidth = 1.5;
        for (const r of [120, 240, 360]) {
          bctx.beginPath();
          bctx.arc(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2, r, 0, Math.PI * 2);
          bctx.stroke();
        }
      }

      // Center poker suit watermark
      if (theme.suit) {
        bctx.save();
        bctx.font = '900 130px "Segoe UI", serif';
        bctx.textAlign = 'center';
        bctx.textBaseline = 'middle';
        bctx.fillStyle = theme.grid;
        bctx.fillText(theme.suit, C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2);
        bctx.restore();
      }

      // Arena perimeter border
      bctx.strokeStyle = theme.border;
      bctx.lineWidth = theme.pattern === 'heavy' || theme.pattern === 'overdrive' ? 3 : 2;
      bctx.strokeRect(
        C.WALL_PADDING,
        C.WALL_PADDING,
        C.ARENA_WIDTH - C.WALL_PADDING * 2,
        C.ARENA_HEIGHT - C.WALL_PADDING * 2
      );
      this.bgDirty = false;
    }

    drawBackground(ctx) {
      if (this.bgDirty) {
        this.rebuildBackgroundCache();
      }
      ctx.drawImage(this.bgCache, 0, 0);

      // Draw active arena pulse rings
      if (this.pulses.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < this.pulses.length; i++) {
          const p = this.pulses[i];
          const ratio = Math.max(0, p.life / p.maxLife);
          ctx.globalAlpha = ratio * 0.45;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * ratio + 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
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
