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
      this.powerupDrops = [];
      this.obstacles = [];
      this.pulses = [];
      this.levelElapsed = 0;
      this.nextPowerupDropTime = 18;
      this.theme = C.LEVELS[0].theme;
      this.bgCache = document.createElement('canvas');
      this.bgCache.width = C.ARENA_WIDTH;
      this.bgCache.height = C.ARENA_HEIGHT;
      this.bgDirty = true;

      this.time = 0;
      this.crowdExcitement = 0;
      this.initColosseumDetails();
    }

    initColosseumDetails() {
      // Populate spectators in the outer Colosseum stands (just outside WALL_PADDING)
      this.crowd = [];
      const W = C.ARENA_WIDTH;
      const H = C.ARENA_HEIGHT;
      const pad = C.WALL_PADDING;
      const colors = ['#ff4ecd', '#00f5d4', '#ff9a52', '#fff5fb', '#c2a8d8'];

      const addRow = (x1, y1, x2, y2, count) => {
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          this.crowd.push({
            x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 4,
            y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 3,
            phase: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 2.1 + Math.random() * 1.1,
          });
        }
      };

      // Top & bottom stands
      addRow(40, 7, W - 40, 7, 54);
      addRow(40, H - 7, W - 40, H - 7, 54);
      // Left & right stands
      addRow(7, 36, 7, H - 36, 32);
      addRow(W - 7, 36, W - 7, H - 36, 32);

      // 6 Roman Braziers at corners & mid-flanks
      this.braziers = [
        { x: pad + 10, y: pad + 10 },
        { x: W - pad - 10, y: pad + 10 },
        { x: pad + 10, y: H - pad - 10 },
        { x: W - pad - 10, y: H - pad - 10 },
        { x: W / 2, y: pad + 6 },
        { x: W / 2, y: H - pad - 6 },
      ];

      // Ambient drifting embers across the arena floor
      this.embers = Array.from({ length: 24 }, () => ({
        x: pad + Math.random() * (W - pad * 2),
        y: pad + Math.random() * (H - pad * 2),
        vx: 10 + Math.random() * 18,
        vy: -8 - Math.random() * 16,
        size: 1.2 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    exciteCrowd(amount = 0.45) {
      this.crowdExcitement = Math.min(1, this.crowdExcitement + amount);
    }

    reset() {
      this.level = 1;
      this.pendingSpawns.length = 0;
      this.orbs.length = 0;
      this.powerupDrops.length = 0;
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

    queueLevel(levelNum, upgradeCount = 0) {
      this.level = levelNum;
      this.levelBannerTimer = 2.4;

      const preset = C.LEVELS[levelNum - 1];
      const list = [];

      if (preset) {
        this.levelName = preset.name;
        this.levelSubtitle =
          upgradeCount > 0
            ? `${preset.subtitle} • Threat +${upgradeCount * 5}%`
            : preset.subtitle;
        this.speedScale = preset.speedScale + upgradeCount * 0.05;
        this.spawnInterval = Math.max(0.18, preset.spawnInterval * Math.pow(0.95, upgradeCount));
        this.theme = preset.theme;
        this.obstacles = (preset.obstacles || []).map((o) => ({ ...o }));

        for (const [type, count] of Object.entries(preset.composition)) {
          for (let i = 0; i < count; i++) {
            list.push(type);
          }
        }

        // Add bonus threat enemies scaling with retained powerups
        const bonusPool =
          levelNum >= 4
            ? ['armored', 'lancer', 'phantom']
            : levelNum >= 3
              ? ['lancer', 'phantom', 'flanker']
              : ['flanker', 'phantom', 'rusher'];
        for (let i = 0; i < upgradeCount; i++) {
          list.push(bonusPool[i % bonusPool.length]);
        }
      } else {
        // Endless Overdrive (Level 6+)
        const extra = levelNum - C.TOTAL_CAMPAIGN_LEVELS;
        this.levelName = 'ENDLESS OVERDRIVE';
        this.levelSubtitle = `Escalation Tier ${extra} • Threat +${upgradeCount * 5}%`;
        this.speedScale = Math.min(1.75, 1.28 + extra * 0.05 + upgradeCount * 0.04);
        this.spawnInterval = Math.max(0.17, (0.31 - extra * 0.02) * Math.pow(0.95, upgradeCount));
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
      this.levelElapsed = 0;
      this.nextPowerupDropTime = 18;
      this.powerupDrops.length = 0;
      this.bgDirty = true;
    }

    getRemainingCount(enemies) {
      return this.pendingSpawns.length + enemies.length;
    }

    update(dt, player, enemies, sound, onLevelComplete) {
      this.time += dt;
      this.levelElapsed += dt;
      if (this.crowdExcitement > 0) {
        this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.55);
      }

      // Spawn a mid-level powerup if the player is taking longer to clear the level
      if (this.levelElapsed >= this.nextPowerupDropTime && enemies.length > 0) {
        this.spawnMidLevelPowerup(player);
        this.nextPowerupDropTime += 16;
      }

      // Drift ambient embers
      const pad = C.WALL_PADDING;
      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x > C.ARENA_WIDTH - pad) e.x = pad;
        if (e.y < pad) e.y = C.ARENA_HEIGHT - pad;
      }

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

      // Update mid-level powerup drops
      for (let i = this.powerupDrops.length - 1; i >= 0; i--) {
        const drop = this.powerupDrops[i];
        drop.life -= dt;
        drop.pulse += dt * 4.5;
        if (drop.life <= 0) {
          this.powerupDrops.splice(i, 1);
        }
      }
    }

    spawnMidLevelPowerup(player) {
      if (this.powerupDrops.length >= 2 || !C.POWERUPS || C.POWERUPS.length === 0) return;
      const pos = this.findSafeSpawn(player);
      const powerup = C.POWERUPS[Math.floor(Math.random() * C.POWERUPS.length)];
      this.powerupDrops.push({
        x: pos.x,
        y: pos.y,
        radius: 15,
        life: 14,
        maxLife: 14,
        pulse: 0,
        powerup,
      });
      this.triggerPulse(pos.x, pos.y, '#ff4ecd', 180);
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

      // Center Colosseum rings & Roman radial spokes
      bctx.save();
      bctx.strokeStyle = theme.gridAccent;
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.ellipse(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2, 220, 140, 0, 0, Math.PI * 2);
      bctx.stroke();
      bctx.beginPath();
      bctx.ellipse(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2, 430, 270, 0, 0, Math.PI * 2);
      bctx.stroke();

      // Gladiator Gate Archways (North, South, West, East)
      bctx.fillStyle = theme.bg;
      bctx.strokeStyle = theme.border;
      bctx.lineWidth = 2;
      const cx = C.ARENA_WIDTH / 2;
      const cy = C.ARENA_HEIGHT / 2;
      // Top & Bottom gates
      bctx.strokeRect(cx - 46, 2, 92, C.WALL_PADDING);
      bctx.strokeRect(cx - 46, C.ARENA_HEIGHT - C.WALL_PADDING - 2, 92, C.WALL_PADDING);
      // Left & Right gates
      bctx.strokeRect(2, cy - 42, C.WALL_PADDING, 84);
      bctx.strokeRect(C.ARENA_WIDTH - C.WALL_PADDING - 2, cy - 42, C.WALL_PADDING, 84);
      bctx.restore();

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

      // Subtle GTA 6 Leonida palm silhouettes in outer arena corners
      const drawPalm = (px, py, flipX, flipY) => {
        bctx.save();
        bctx.translate(px, py);
        bctx.scale(flipX, flipY);
        bctx.strokeStyle = theme.grid;
        bctx.lineWidth = 2.2;
        for (let i = 0; i < 5; i++) {
          const a = 0.25 + i * 0.28;
          bctx.beginPath();
          bctx.moveTo(0, 0);
          bctx.quadraticCurveTo(Math.cos(a) * 32, Math.sin(a) * 18, Math.cos(a) * 54, Math.sin(a) * 46);
          bctx.stroke();
        }
        bctx.restore();
      };
      drawPalm(C.WALL_PADDING + 4, C.WALL_PADDING + 4, 1, 1);
      drawPalm(C.ARENA_WIDTH - C.WALL_PADDING - 4, C.WALL_PADDING + 4, -1, 1);
      drawPalm(C.WALL_PADDING + 4, C.ARENA_HEIGHT - C.WALL_PADDING - 4, 1, -1);
      drawPalm(C.ARENA_WIDTH - C.WALL_PADDING - 4, C.ARENA_HEIGHT - C.WALL_PADDING - 4, -1, -1);

      this.bgDirty = false;
    }

    drawBackground(ctx) {
      if (this.bgDirty) {
        this.rebuildBackgroundCache();
      }
      ctx.drawImage(this.bgCache, 0, 0);

      // Sweeping GTA 6 Vice neon searchlights across the arena floor
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamColors = ['rgba(0, 245, 212, 0.055)', 'rgba(255, 78, 205, 0.055)'];
      for (let i = 0; i < 2; i++) {
        const originX = i === 0 ? 0 : C.ARENA_WIDTH;
        const originY = C.ARENA_HEIGHT / 2;
        const baseAngle = i === 0 ? 0 : Math.PI;
        const sweep = Math.sin(this.time * (0.65 + i * 0.25) + i * 1.4) * 0.48;
        const angle = baseAngle + sweep;
        const len = 760;
        const spread = 0.14;

        ctx.fillStyle = beamColors[i];
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(originX + Math.cos(angle - spread) * len, originY + Math.sin(angle - spread) * len);
        ctx.lineTo(originX + Math.cos(angle + spread) * len, originY + Math.sin(angle + spread) * len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Animated Roman Colosseum crowd in outer stands
      const cheerSpeed = 3.5 + this.crowdExcitement * 12;
      const cheerAmp = 1.2 + this.crowdExcitement * 3.8;
      ctx.save();
      for (let i = 0; i < this.crowd.length; i++) {
        const s = this.crowd[i];
        const jump = Math.abs(Math.sin(this.time * cheerSpeed + s.phase)) * cheerAmp;
        ctx.globalAlpha = 0.48 + this.crowdExcitement * 0.45;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y - jump, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ambient floating embers
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        const flicker = 0.25 + 0.35 * Math.sin(this.time * 4 + e.phase);
        ctx.globalAlpha = flicker;
        ctx.fillStyle = '#ff9a52';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blazing Roman Braziers with flickering torchlight
      for (let i = 0; i < this.braziers.length; i++) {
        const b = this.braziers[i];
        const flick = 0.82 + 0.25 * Math.sin(this.time * 16 + i * 2.1);
        // Warm glow halo
        ctx.globalAlpha = 0.22 * flick + this.crowdExcitement * 0.12;
        ctx.fillStyle = '#ff7b54';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 26 * flick, 0, Math.PI * 2);
        ctx.fill();
        // Inner flame core
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#ffe39f';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5.5 * flick, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw active arena pulse rings
      if (this.pulses.length > 0) {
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
      }
      ctx.restore();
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

      // Draw mid-level timed powerup drops
      for (const drop of this.powerupDrops) {
        const r = drop.radius + Math.sin(drop.pulse) * 2;
        const lifeRatio = Math.max(0, drop.life / drop.maxLife);
        ctx.save();
        ctx.globalAlpha = lifeRatio < 0.25 ? (Math.floor(drop.life * 12) % 2 === 0 ? 0.35 : 0.95) : 0.95;

        // Outer rotating neon ring
        ctx.strokeStyle = '#ff4ecd';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lifeRatio);
        ctx.stroke();

        // Dark Vice core + cyan border
        ctx.fillStyle = '#140826';
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Powerup icon
        ctx.font = '16px "Segoe UI Emoji", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(drop.powerup.icon, drop.x, drop.y + 1);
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
