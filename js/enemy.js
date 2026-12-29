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

      // Spawn telegraph
      this.spawnTimer = C.SPAWN_TELEGRAPH_TIME;
      this.active = false;
      this.hitFlash = 0;

      // AI state
      this.orbitSign = Math.random() < 0.5 ? 1 : -1;
      this.aiState = 'chase'; // chase | telegraph | lunge | recover
      this.stateTimer = 0;
      this.lungeCooldown = 1.0 + Math.random() * 1.2;
      this.lungeDirX = 1;
      this.lungeDirY = 0;
    }

    update(dt, player, allEnemies) {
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
      } else {
        this.updateChaser(dt, player, sepX, sepY);
      }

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
    }

    updateChaser(dt, player, sepX, sepY) {
      // Predict player position slightly for smarter interception
      const lead = this.type === 'rusher' ? 0.22 : 0.12;
      const targetX = player.x + player.vx * lead;
      const targetY = player.y + player.vy * lead;

      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const dist = Math.hypot(dx, dy) || 1;

      const dirX = dx / dist + sepX * 1.15;
      const dirY = dy / dist + sepY * 1.15;
      const norm = Math.hypot(dirX, dirY) || 1;

      // Rushers sprint slightly faster when close
      const burst = this.type === 'rusher' && dist < 170 ? 1.18 : 1.0;
      const desiredVx = (dirX / norm) * this.speed * burst;
      const desiredVy = (dirY / norm) * this.speed * burst;

      const blend = 1 - Math.pow(0.015, dt);
      this.vx += (desiredVx - this.vx) * blend;
      this.vy += (desiredVy - this.vy) * blend;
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

      const desiredVx = (dirX / norm) * this.speed;
      const desiredVy = (dirY / norm) * this.speed;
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
        // Draw spawn telegraph ring
        const progress = 1 - Math.max(0, this.spawnTimer / C.SPAWN_TELEGRAPH_TIME);
        ctx.save();
        ctx.strokeStyle = this.color;
        ctx.globalAlpha = 0.3 + 0.6 * progress;
        ctx.lineWidth = 2;
        const ringRadius = this.radius * (2.2 - 1.2 * progress);
        ctx.beginPath();
        ctx.arc(this.x, this.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.25 * progress;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      ctx.save();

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

      ctx.translate(this.x, this.y);
      ctx.shadowBlur = 12;
      ctx.shadowColor = this.glow;
      ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : this.color;

      if (this.type === 'rusher') {
        // Triangle pointing along velocity
        const angle = Math.atan2(this.vy, this.vx);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(this.radius + 2, 0);
        ctx.lineTo(-this.radius * 0.8, -this.radius * 0.8);
        ctx.lineTo(-this.radius * 0.8, this.radius * 0.8);
        ctx.closePath();
        ctx.fill();
      } else if (this.type === 'flanker') {
        // Diamond
        const angle = Math.atan2(this.vy, this.vx);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(this.radius, 0);
        ctx.lineTo(0, -this.radius * 0.78);
        ctx.lineTo(-this.radius, 0);
        ctx.lineTo(0, this.radius * 0.78);
        ctx.closePath();
        ctx.fill();
      } else if (this.type === 'lancer') {
        // Sharp spearhead
        const angle =
          this.aiState === 'telegraph' || this.aiState === 'lunge'
            ? Math.atan2(this.lungeDirY, this.lungeDirX)
            : Math.atan2(this.vy, this.vx);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(this.radius + 5, 0);
        ctx.lineTo(-this.radius * 0.85, -this.radius * 0.65);
        ctx.lineTo(-this.radius * 0.4, 0);
        ctx.lineTo(-this.radius * 0.85, this.radius * 0.65);
        ctx.closePath();
        ctx.fill();
      } else if (this.type === 'armored') {
        // Hexagon + armor ring if hp > 1
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const px = Math.cos(a) * this.radius;
          const py = Math.sin(a) * this.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        if (this.hp > 1) {
          ctx.strokeStyle = '#e0b3ff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  window.DashArena.Enemy = Enemy;
})();
