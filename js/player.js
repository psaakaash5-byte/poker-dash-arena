(function () {
  'use strict';

  window.DashArena = window.DashArena || {};
  const C = window.DashArena.CONSTANTS;

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.prevX = x;
      this.prevY = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = C.PLAYER_RADIUS;

      this.hp = C.PLAYER_MAX_HP;
      this.maxHp = C.PLAYER_MAX_HP;
      this.invulnTimer = 0;

      // Facing vector (default right)
      this.facingX = 1;
      this.facingY = 0;

      // Dash state
      this.isDashing = false;
      this.dashTimer = 0;
      this.dashElapsed = 0;
      this.dashGraceTimer = 0;
      this.dashCooldown = 0;
      this.dashBufferTimer = 0;
      this.dashDirX = 1;
      this.dashDirY = 0;
      this.afterimageTimer = 0;
      this.enemiesHitThisDash = new Set();
      this.passesThisDash = 0;
      this.perfectDashActive = false;

      // Chain combo state
      this.chainCount = 0;
      this.chainTimer = 0;
      this.comboPopTimer = 0;

      // Retained roguelite powerups
      this.upgrades = [];
      this.mods = this.createDefaultMods();
      this.hasRomanCrown = false;

      // Sprite Animator
      window.DashArena.SpriteBank.init();
      this.animator = new window.DashArena.SpriteAnimator(window.DashArena.SpriteBank.player);
    }

    createDefaultMods() {
      return {
        cooldownMult: 1,
        dashDurationBonus: 0,
        moveSpeedMult: 1,
        chainWindowBonus: 0,
        perfectRadiusBonus: 0,
        perfectScoreBonus: 0,
        scoreMult: 1,
      };
    }

    applyPowerup(id) {
      this.upgrades.push(id);
      if (id === 'turbo_cd') this.mods.cooldownMult *= 0.82;
      else if (id === 'extended_blade') this.mods.dashDurationBonus += 0.025;
      else if (id === 'quickstep') this.mods.moveSpeedMult += 0.12;
      else if (id === 'combo_keeper') this.mods.chainWindowBonus += 0.7;
      else if (id === 'perfect_eye') {
        this.mods.perfectRadiusBonus += 24;
        this.mods.perfectScoreBonus += 100;
      } else if (id === 'high_stakes') {
        this.mods.scoreMult += 0.25;
      } else if (id === 'vitality') {
        this.maxHp += 1;
        this.hp = Math.min(this.maxHp, this.hp + 1);
      }
    }

    getChainWindow() {
      return C.CHAIN_WINDOW + this.mods.chainWindowBonus;
    }

    getEffectiveDashCooldown() {
      return C.DASH_COOLDOWN * this.mods.cooldownMult;
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.prevX = x;
      this.prevY = y;
      this.vx = 0;
      this.vy = 0;
      this.maxHp = C.PLAYER_MAX_HP;
      this.hp = this.maxHp;
      this.invulnTimer = 0;
      this.facingX = 1;
      this.facingY = 0;
      this.isDashing = false;
      this.dashTimer = 0;
      this.dashElapsed = 0;
      this.dashGraceTimer = 0;
      this.dashCooldown = 0;
      this.dashBufferTimer = 0;
      this.enemiesHitThisDash.clear();
      this.passesThisDash = 0;
      this.perfectDashActive = false;
      this.chainCount = 0;
      this.chainTimer = 0;
      this.comboPopTimer = 0;
      this.upgrades = [];
      this.mods = this.createDefaultMods();
      this.hasRomanCrown = false;
      this.animator.play('idle', { forceRestart: true });
    }

    queueDash() {
      this.dashBufferTimer = C.DASH_BUFFER_TIME;
    }

    isDashLethal() {
      return this.isDashing || this.dashGraceTimer > 0;
    }

    isPoweredDash() {
      return this.chainCount >= C.POWERED_CHAIN_THRESHOLD;
    }

    getDashReadyRatio() {
      if (this.isDashing) return 1;
      if (this.dashCooldown <= 0) return 1;
      return Math.max(0, 1 - this.dashCooldown / this.getEffectiveDashCooldown());
    }

    onDashKill() {
      // Refund cooldown so the player can immediately chain-dash!
      this.dashCooldown = Math.min(this.dashCooldown, C.DASH_KILL_COOLDOWN);
      this.chainCount += 1;
      this.chainTimer = this.getChainWindow();
      this.comboPopTimer = 0.22;
      return this.chainCount;
    }

    takeDamage(amount = 1) {
      if (this.invulnTimer > 0 || this.isDashLethal()) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = C.PLAYER_INVULN_TIME;
      // Taking damage breaks active chain
      this.chainCount = 0;
      this.chainTimer = 0;
      this.comboPopTimer = 0;
      if (this.hp <= 0) {
        this.animator.play('defeat', { forceRestart: true, lock: true });
      } else {
        this.animator.play('damage', { forceRestart: true, lock: true });
      }
      return true;
    }

    heal(amount = 1) {
      if (this.hp >= this.maxHp) return false;
      this.hp = Math.min(this.maxHp, this.hp + amount);
      return true;
    }

    update(dt, input, particles, sound, arena) {
      this.prevX = this.x;
      this.prevY = this.y;

      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      if (this.dashBufferTimer > 0) this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
      if (this.dashGraceTimer > 0) this.dashGraceTimer = Math.max(0, this.dashGraceTimer - dt);

      if (this.comboPopTimer > 0) this.comboPopTimer = Math.max(0, this.comboPopTimer - dt);

      if (this.chainCount > 0) {
        this.chainTimer -= dt;
        if (this.chainTimer <= 0) {
          const expiredCount = this.chainCount;
          this.chainCount = 0;
          this.chainTimer = 0;
          if (expiredCount >= 2 && particles) {
            particles.spawnText(this.x, this.y - 22, `CHAIN x${expiredCount} ENDED`, '#8ea3c7', 0.9);
          }
        }
      }

      // Compute normalized directional input (WASD + Arrows)
      let moveX = 0;
      let moveY = 0;
      if (input.left) moveX -= 1;
      if (input.right) moveX += 1;
      if (input.up) moveY -= 1;
      if (input.down) moveY += 1;

      const moveLen = Math.hypot(moveX, moveY);
      if (moveLen > 0) {
        moveX /= moveLen;
        moveY /= moveLen;
        this.facingX = moveX;
        this.facingY = moveY;
      }

      // Trigger buffered dash if ready
      if (this.dashBufferTimer > 0 && !this.isDashing && this.dashCooldown <= 0) {
        this.startDash(moveLen > 0 ? moveX : this.facingX, moveLen > 0 ? moveY : this.facingY, particles, sound);
      }

      if (this.isDashing) {
        this.dashTimer -= dt;
        this.dashElapsed += dt;
        this.vx = this.dashDirX * C.DASH_SPEED;
        this.vy = this.dashDirY * C.DASH_SPEED;

        const trailColor = this.perfectDashActive || this.isPoweredDash()
          ? C.COLORS.playerPowered
          : C.COLORS.player;

        this.afterimageTimer -= dt;
        if (this.afterimageTimer <= 0) {
          particles.spawnAfterimage(this.x, this.y, this.radius, trailColor);
          this.afterimageTimer = 0.014;
        }

        if (this.dashTimer <= 0) {
          this.isDashing = false;
          this.dashGraceTimer = C.DASH_END_GRACE;
          // Crisp post-dash exit momentum
          this.vx = this.dashDirX * C.PLAYER_MOVE_SPEED * 0.8;
          this.vy = this.dashDirY * C.PLAYER_MOVE_SPEED * 0.8;
          // x3+ Frenzy shockwave ring at dash endpoint
          if (this.chainCount >= 3) {
            const endColor = this.chainCount >= 4 ? '#ff2e88' : C.COLORS.playerPowered;
            particles.spawnRing(this.x, this.y, endColor, 54, 2.5);
          }
        }
      } else {
        // Responsive top-down acceleration & friction (+10% speed at x4+ Hyper Chain)
        const speedMult = (this.chainCount >= 4 ? 1.1 : 1.0) * this.mods.moveSpeedMult;
        if (moveLen > 0) {
          const targetVx = moveX * C.PLAYER_MOVE_SPEED * speedMult;
          const targetVy = moveY * C.PLAYER_MOVE_SPEED * speedMult;
          this.vx = approach(this.vx, targetVx, C.PLAYER_ACCEL * dt);
          this.vy = approach(this.vy, targetVy, C.PLAYER_ACCEL * dt);
        } else {
          this.vx = approach(this.vx, 0, C.PLAYER_FRICTION * dt);
          this.vy = approach(this.vy, 0, C.PLAYER_FRICTION * dt);
        }
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Clamp to arena walls
      const minX = C.WALL_PADDING + this.radius;
      const maxX = C.ARENA_WIDTH - C.WALL_PADDING - this.radius;
      const minY = C.WALL_PADDING + this.radius;
      const maxY = C.ARENA_HEIGHT - C.WALL_PADDING - this.radius;

      if (this.x < minX) {
        this.x = minX;
        this.vx = 0;
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = 0;
      }

      if (this.y < minY) {
        this.y = minY;
        this.vy = 0;
      } else if (this.y > maxY) {
        this.y = maxY;
        this.vy = 0;
      }

      if (arena) {
        arena.resolveCircleObstacle(this);
      }

      if (this.isDashing) {
        const trailColor =
          this.chainCount >= 4
            ? '#ff2e88'
            : this.perfectDashActive || this.isPoweredDash()
              ? C.COLORS.playerPowered
              : C.COLORS.player;
        const ribbonWidth = this.chainCount >= 3 ? 26 : 20;
        particles.spawnDashRibbon(this.prevX, this.prevY, this.x, this.y, trailColor, ribbonWidth);
        if (particles.spawnSpeedLine) {
          particles.spawnSpeedLine(this.x, this.y, this.dashDirX, this.dashDirY, trailColor);
        }
      }

      // Drive sprite animation state smoothly
      const speedMag = Math.hypot(this.vx, this.vy);
      if (this.hp <= 0) {
        this.animator.play('defeat');
      } else if (this.isDashing) {
        this.animator.play('dash');
      } else if (speedMag > 25) {
        this.animator.play('run');
      } else {
        this.animator.play('idle');
      }
      const animRate = this.animator.state === 'run' ? Math.max(0.7, speedMag / C.PLAYER_MOVE_SPEED) : 1;
      this.animator.update(dt, animRate);
    }

    startDash(dirX, dirY, particles, sound) {
      this.isDashing = true;
      this.dashTimer = C.DASH_DURATION + this.mods.dashDurationBonus;
      this.dashElapsed = 0;
      this.dashCooldown = this.getEffectiveDashCooldown();
      this.dashBufferTimer = 0;
      this.dashDirX = dirX;
      this.dashDirY = dirY;
      this.afterimageTimer = 0;
      this.enemiesHitThisDash.clear();
      this.passesThisDash = 0;
      this.perfectDashActive = false;

      const color = this.isPoweredDash() ? C.COLORS.playerPowered : C.COLORS.player;
      particles.spawnRing(this.x, this.y, color, 42, 3);
      particles.spawnDirectionalSlash(this.x, this.y, -dirX, -dirY, color);
      sound.playDash();
    }

    draw(ctx) {
      const blinking = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;
      if (blinking) return;

      const powered = this.isPoweredDash();
      const baseColor = this.isDashing
        ? '#ffffff'
        : powered
          ? C.COLORS.playerPowered
          : C.COLORS.player;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Dash ready halo or radial recharge arc
      if (this.isDashLethal()) {
        // Temporary collision/damage immunity aura
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      } else if (this.dashCooldown <= 0) {
        ctx.strokeStyle = powered ? 'rgba(255, 190, 61, 0.6)' : 'rgba(45, 226, 230, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const ratio = this.getDashReadyRatio();
        ctx.strokeStyle = 'rgba(142, 163, 199, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }

      // Rotate toward facing/dash direction
      const angle = Math.atan2(
        this.isDashing ? this.dashDirY : this.facingY,
        this.isDashing ? this.dashDirX : this.facingX
      );

      ctx.shadowBlur = this.isDashing ? 22 : 12;
      ctx.shadowColor = powered ? C.COLORS.playerPowered : C.COLORS.player;
      ctx.restore();

      this.animator.draw(ctx, this.x, this.y, angle, this.isDashing ? 1.12 : 1);

      // Draw Roman Laurel Crown above player when earned (Level 5 cleared)
      if (this.hasRomanCrown && this.hp > 0) {
        ctx.save();
        ctx.translate(this.x, this.y - this.radius - 11);
        ctx.strokeStyle = '#f5d061';
        ctx.fillStyle = '#f5d061';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 3, 9, Math.PI * 0.15, Math.PI * 0.85, false);
        ctx.stroke();
        // Laurel tips + cyan jewel
        ctx.beginPath();
        ctx.arc(-8, -1, 2.2, 0, Math.PI * 2);
        ctx.arc(8, -1, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#00f5d4';
        ctx.beginPath();
        ctx.arc(0, -3, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function approach(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  window.DashArena.Player = Player;
})();
