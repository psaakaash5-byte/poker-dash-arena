(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;

  let nextEnemyId = 1;

  class Enemy {
    constructor(type, x, y, waveScale = 1) {
      const cfg = C.ENEMY_TYPES[type];
      this.id = nextEnemyId++;
      this.type = type;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = cfg.radius;
      this.speed = cfg.speed * waveScale;
      this.hp = cfg.hp;
      this.maxHp = cfg.hp;
      this.score = cfg.score;
      this.color = cfg.color;
      this.glow = cfg.glow;
      this.powerTier = cfg.powerTier || 1;
      this.powerName = cfg.powerName || '';

      // Spawn telegraph & countdown for high-power enemies
      this.spawnDuration = cfg.spawnTime || C.SPAWN_TELEGRAPH_TIME;
      this.spawnTimer = this.spawnDuration;
      this.active = false;
      this.hitFlash = 0;
      this.inPerfectWindow = false;

      // AI state
      this.orbitSign = Math.random() < 0.5 ? 1 : -1;
      this.aiState = 'chase'; // chase | telegraph | lunge | recover | juke_warn | juke
      this.stateTimer = 0;
      this.lungeCooldown = 1.0 + Math.random() * 1.2;
      this.lungeDirX = 1;
      this.lungeDirY = 0;
      this.weavePhase = Math.random() * Math.PI * 2;
      this.jukeTimer = 1.2 + Math.random() * 1.4;
      this.jukeDirX = 0;
      this.jukeDirY = 0;

      window.DashArena.SpriteBank.init();
      this.animator = new window.DashArena.SpriteAnimator(window.DashArena.SpriteBank.enemies[type]);
    }

    update(dt, player, allEnemies, arena) {
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

      if (!this.active) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.active = true;
        }
        return;
      }

      // Compute separation force from neighboring active enemies
      let sepX = 0;
      let sepY = 0;
      for (const other of allEnemies) {
        if (other === this || !other.active) continue;
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.radius + other.radius + 14;
        if (dist > 0.001 && dist < minDist) {
          const push = (minDist - dist) / minDist;
          sepX += (dx / dist) * push;
          sepY += (dy / dist) * push;
        }
      }

      if (this.type === 'lancer') {
        this.updateLancer(dt, player, sepX, sepY);
      } else if (this.type === 'flanker') {
        this.updateFlanker(dt, player, sepX, sepY);
      } else if (this.type === 'phantom') {
        this.updatePhantom(dt, player, sepX, sepY);
      } else {
        this.updateChaser(dt, player, sepX, sepY);
      }

      const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);
      this.inPerfectWindow =
        distToPlayer <= C.PERFECT_DANGER_RADIUS + this.radius + player.radius ||
        (this.type === 'lancer' && (this.aiState === 'telegraph' || this.aiState === 'lunge'));

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Keep inside arena bounds
      const minX = C.WALL_PADDING + this.radius;
      const maxX = C.ARENA_WIDTH - C.WALL_PADDING - this.radius;
      const minY = C.WALL_PADDING + this.radius;
      const maxY = C.ARENA_HEIGHT - C.WALL_PADDING - this.radius;

      if (this.x < minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx) * 0.4;
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx) * 0.4;
      }
      if (this.y < minY) {
        this.y = minY;
        this.vy = Math.abs(this.vy) * 0.4;
      } else if (this.y > maxY) {
        this.y = maxY;
        this.vy = -Math.abs(this.vy) * 0.4;
      }

      if (arena) {
        for (const o of arena.obstacles) {
          const cx = o.x + o.w / 2;
          const cy = o.y + o.h / 2;
          const dx = this.x - cx;
          const dy = this.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const avoidRadius = Math.max(o.w, o.h) * 0.65 + this.radius + 22;
          if (dist < avoidRadius) {
            const push = ((avoidRadius - dist) / avoidRadius) * 420 * dt;
            this.vx += (dx / dist) * push;
            this.vy += (dy / dist) * push;
          }
        }
        arena.resolveCircleObstacle(this);
      }

      const speedMag = Math.hypot(this.vx, this.vy);
      if (this.hitFlash > 0) {
        this.animator.play('damage', { lock: true });
      } else if (speedMag > 22) {
        this.animator.play('run');
      } else {
        this.animator.play('idle');
      }
      this.animator.update(dt);
    }

    updateChaser(dt, player, sepX, sepY) {
      // Dynamic path interception based on distance & speed
      const rawDist = Math.hypot(player.x - this.x, player.y - this.y);
      const lead = this.type === 'rusher' ? Math.min(0.42, rawDist / (this.speed * 1.65)) : 0.16;
      const targetX = player.x + player.vx * lead;
      const targetY = player.y + player.vy * lead;

      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const dist = Math.hypot(dx, dy) || 1;

      const dirX = dx / dist + sepX * 1.15;
      const dirY = dy / dist + sepY * 1.15;
      const norm = Math.hypot(dirX, dirY) || 1;

      // Pack Surge (Rusher) & Aegis Enrage (Armored at 1 HP)
      let burst = 1.0;
      if (this.type === 'rusher' && dist < 170) {
        burst = 1.22;
      } else if (this.type === 'armored' && this.hp === 1) {
        burst = 1.28;
      }
      const desiredVx = (dirX / norm) * this.speed * burst;
      const desiredVy = (dirY / norm) * this.speed * burst;

      const blend = 1 - Math.pow(0.015, dt);
      this.vx += (desiredVx - this.vx) * blend;
      this.vy += (desiredVy - this.vy) * blend;
    }

    updatePhantom(dt, player, sepX, sepY) {
      this.weavePhase += dt * 5.2;

      if (this.aiState === 'juke_warn') {
        this.vx *= 0.85;
        this.vy *= 0.85;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.aiState = 'juke';
          this.stateTimer = 0.16;
          this.vx = this.jukeDirX * (this.speed * 2.15);
          this.vy = this.jukeDirY * (this.speed * 2.15);
        }
        return;
      }

      if (this.aiState === 'juke') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.aiState = 'chase';
          this.jukeTimer = 1.1 + Math.random() * 1.3;
        }
        return;
      }

      // Predictive intercept with sinusoidal weave
      const dx = player.x + player.vx * 0.25 - this.x;
      const dy = player.y + player.vy * 0.25 - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      const weave = Math.sin(this.weavePhase) * 0.85;
      const px = -ny * weave;
      const py = nx * weave;

      const dirX = nx + px + sepX * 1.1;
      const dirY = ny + py + sepY * 1.1;
      const norm = Math.hypot(dirX, dirY) || 1;

      const blend = 1 - Math.pow(0.02, dt);
      this.vx += ((dirX / norm) * this.speed - this.vx) * blend;
      this.vy += ((dirY / norm) * this.speed - this.vy) * blend;

      this.jukeTimer -= dt;
      if (this.jukeTimer <= 0 && dist > 75 && dist < 320) {
        this.aiState = 'juke_warn';
        this.stateTimer = 0.2;
        this.orbitSign = Math.random() < 0.5 ? 1 : -1;
        // Snap laterally + slightly forward to stay unpredictable
        const jx = -ny * this.orbitSign + nx * 0.35;
        const jy = nx * this.orbitSign + ny * 0.35;
        const jLen = Math.hypot(jx, jy) || 1;
        this.jukeDirX = jx / jLen;
        this.jukeDirY = jy / jLen;
      }
    }

    updateFlanker(dt, player, sepX, sepY) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      // Perpendicular tangent for flanking orbit
      const tx = -ny * this.orbitSign;
      const ty = nx * this.orbitSign;

      // Circle at ~155px unless player is on dash cooldown, then close in!
      const desiredRange = player.dashCooldown > 0.25 ? 20 : 155;
      const radialWeight = dist > desiredRange ? 0.85 : -0.45;
      const tangentWeight = dist < 240 ? 0.95 : 0.35;

      const dirX = nx * radialWeight + tx * tangentWeight + sepX * 1.25;
      const dirY = ny * radialWeight + ty * tangentWeight + sepY * 1.25;
      const norm = Math.hypot(dirX, dirY) || 1;

      // Slipstream: dive faster when player's dash is on cooldown
      const slipstream = player.dashCooldown > 0.25 ? 1.22 : 1.0;
      const desiredVx = (dirX / norm) * this.speed * slipstream;
      const desiredVy = (dirY / norm) * this.speed * slipstream;
      const blend = 1 - Math.pow(0.015, dt);
      this.vx += (desiredVx - this.vx) * blend;
      this.vy += (desiredVy - this.vy) * blend;
    }

    updateLancer(dt, player, sepX, sepY) {
      const cfg = C.ENEMY_TYPES.lancer;

      if (this.aiState === 'chase') {
        this.lungeCooldown -= dt;
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.hypot(dx, dy) || 1;

        const dirX = dx / dist + sepX * 1.1;
        const dirY = dy / dist + sepY * 1.1;
        const norm = Math.hypot(dirX, dirY) || 1;

        this.vx += ((dirX / norm) * this.speed - this.vx) * (1 - Math.pow(0.02, dt));
        this.vy += ((dirY / norm) * this.speed - this.vy) * (1 - Math.pow(0.02, dt));

        if (this.lungeCooldown <= 0 && dist < 340 && dist > 60) {
          this.aiState = 'telegraph';
          this.stateTimer = cfg.telegraphTime;
          this.vx = 0;
          this.vy = 0;
          // Aim slightly ahead of player
          const aimX = player.x + player.vx * 0.14 - this.x;
          const aimY = player.y + player.vy * 0.14 - this.y;
          const aimLen = Math.hypot(aimX, aimY) || 1;
          this.lungeDirX = aimX / aimLen;
          this.lungeDirY = aimY / aimLen;
        }
      } else if (this.aiState === 'telegraph') {
        this.vx *= 0.85;
        this.vy *= 0.85;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.aiState = 'lunge';
          this.stateTimer = cfg.lungeDuration;
          this.vx = this.lungeDirX * cfg.lungeSpeed;
          this.vy = this.lungeDirY * cfg.lungeSpeed;
        }
      } else if (this.aiState === 'lunge') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.aiState = 'recover';
          this.stateTimer = 0.35;
          this.vx *= 0.25;
          this.vy *= 0.25;
        }
      } else if (this.aiState === 'recover') {
        this.vx *= 0.88;
        this.vy *= 0.88;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.aiState = 'chase';
          this.lungeCooldown = cfg.lungeCooldown;
        }
      }
    }

    draw(ctx) {
      if (!this.active) {
        // Draw spawn telegraph ring + numeric countdown for high-power enemies (Tier 4+)
        const progress = 1 - Math.max(0, this.spawnTimer / this.spawnDuration);
        ctx.save();
        ctx.strokeStyle = this.color;
        ctx.globalAlpha = 0.35 + 0.6 * progress;
        ctx.lineWidth = this.powerTier >= 4 ? 2.8 : 2;
        const ringRadius = this.radius * (2.4 - 1.3 * progress);
        ctx.beginPath();
        ctx.arc(this.x, this.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.25 * progress;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * progress, 0, Math.PI * 2);
        ctx.fill();

        if (this.powerTier >= 4) {
          const secondsLeft = Math.max(1, Math.ceil((this.spawnTimer / 0.8)));
          ctx.globalAlpha = 0.95;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '900 18px "Cascadia Code", Consolas, monospace';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(secondsLeft), this.x, this.y);

          ctx.font = '800 9px "Cascadia Code", Consolas, monospace';
          ctx.fillStyle = this.color;
          ctx.fillText(this.powerName.toUpperCase(), this.x, this.y - this.radius - 14);
        }
        ctx.restore();
        return;
      }

      ctx.save();

      // Subtle golden timing reticle when active enemy is in Perfect Dash window
      if (this.inPerfectWindow) {
        ctx.strokeStyle = 'rgba(255, 190, 61, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Lancer telegraph laser line
      if (this.type === 'lancer' && this.aiState === 'telegraph') {
        const pulse = 0.45 + 0.45 * Math.sin(this.stateTimer * 38);
        ctx.strokeStyle = `rgba(255, 46, 136, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.lungeDirX * 260, this.y + this.lungeDirY * 260);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      let angle = 0;
      if (this.type === 'lancer') {
        angle =
          this.aiState === 'telegraph' || this.aiState === 'lunge'
            ? Math.atan2(this.lungeDirY, this.lungeDirX)
            : Math.atan2(this.vy, this.vx);
      } else if (this.type === 'phantom') {
        angle = this.weavePhase * 0.7;
      } else if (this.type !== 'armored') {
        angle = Math.atan2(this.vy, this.vx);
      }

      ctx.restore();

      // Draw sprite frame
      this.animator.draw(ctx, this.x, this.y, angle, 1);

      // Armor ring & Phantom juke shimmer overlay
      if (this.type === 'armored' && this.hp > 1) {
        ctx.save();
        ctx.strokeStyle = '#e0b3ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (this.type === 'phantom' && this.aiState === 'juke_warn') {
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.DashArena.Enemy = Enemy;
})();
