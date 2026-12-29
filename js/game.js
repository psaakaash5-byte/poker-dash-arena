(function () {
  'use strict';

  const DA = window.DashArena;
  const C = DA.CONSTANTS;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD & Overlay Elements
  const healthBarEl = document.getElementById('health-bar');
  const dashMeterEl = document.getElementById('dash-meter');
  const dashStatusEl = document.getElementById('dash-status');
  const scoreValueEl = document.getElementById('score-value');
  const waveValueEl = document.getElementById('wave-value');
  const foesValueEl = document.getElementById('foes-value');
  const bestValueEl = document.getElementById('best-value');
  const chainBadgeEl = document.getElementById('chain-badge');
  const chainValueEl = document.getElementById('chain-value');
  const chainTimerFillEl = document.getElementById('chain-timer-fill');

  const startOverlay = document.getElementById('start-overlay');
  const tutorialOverlay = document.getElementById('tutorial-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const victoryOverlay = document.getElementById('victory-overlay');
  const powerupOverlay = document.getElementById('powerup-overlay');
  const powerupCardsEl = document.getElementById('powerup-cards');
  const powerupSubEl = document.getElementById('powerup-sub');
  const upgradePillsEl = document.getElementById('upgrade-pills');

  const finalScoreEl = document.getElementById('final-score');
  const finalWaveEl = document.getElementById('final-wave');
  const finalChainEl = document.getElementById('final-chain');
  const finalKillsEl = document.getElementById('final-kills');
  const victoryScoreEl = document.getElementById('victory-score');
  const victoryChainEl = document.getElementById('victory-chain');

  const startBtn = document.getElementById('start-btn');
  const tutorialBtn = document.getElementById('tutorial-btn');
  const tutorialStartBtn = document.getElementById('tutorial-start-btn');
  const tutorialBackBtn = document.getElementById('tutorial-back-btn');
  const resumeBtn = document.getElementById('resume-btn');
  const restartPauseBtn = document.getElementById('restart-pause-btn');
  const restartBtn = document.getElementById('restart-btn');
  const endlessBtn = document.getElementById('endless-btn');
  const restartVictoryBtn = document.getElementById('restart-victory-btn');
  const muteBtn = document.getElementById('mute-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const bgmFileInput = document.getElementById('bgm-file-input');
  const wantedStarsEl = document.getElementById('wanted-stars');
  const radioStationEl = document.getElementById('radio-station');
  const cameoPopupEl = document.getElementById('cameo-popup');
  const cameoImgEl = document.getElementById('cameo-img');
  const cameoNameEl = document.getElementById('cameo-name');
  const cameoQuoteEl = document.getElementById('cameo-quote');

  // Systems
  const sound = new DA.SoundEngine();
  const particles = new DA.ParticleSystem();
  const arena = new DA.Arena();
  const intro = new DA.IntroSequence();
  const player = new DA.Player(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2);

  // Game State
  let state = 'start'; // start | intro | playing | dying | paused | powerup | gameover | victory
  let enemies = [];
  let defeatedSprites = [];
  let draftedPowerups = [];
  let pendingNextLevel = 2;
  let cameoTimeoutId = null;

  const CAMEOS = [
    {
      name: 'MARCO "SHADES" VEGA',
      img: 'assets/cameos/cameo_1.png',
      quotes: [
        '"Oh wow, you cleared a level. Should I call the Leonida press?"',
        '"Slow clap. Really. Only took you half the afternoon."',
        '"Nice dashing, champ. Try not to trip over your own cape next round."',
      ],
    },
    {
      name: 'DON RICARDO DIAZ',
      img: 'assets/cameos/cameo_3.png',
      quotes: [
        '"Impressive... for someone who almost walked straight into a Lancer."',
        '"Congratulations. The next wave actually woke up this time."',
        '"You call that a chain? My accountant moves faster on tax day."',
      ],
    },
  ];
  let score = 0;
  let bestScore = Number(localStorage.getItem('dash_arena_best') || 0);
  let bestChain = 0;
  let totalKills = 0;
  let shakeTimer = 0;
  let shakeMagnitude = 0;
  let hitStopTimer = 0;
  let hurtFlashTimer = 0;
  let timingBanner = null; // { text, color, timer, maxTimer }
  let lastTime = 0;

  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  function setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = C.ARENA_WIDTH * dpr;
    canvas.height = C.ARENA_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildHealthPips() {
    healthBarEl.innerHTML = '';
    for (let i = 0; i < player.maxHp; i++) {
      const pip = document.createElement('div');
      pip.className = 'health-pip';
      healthBarEl.appendChild(pip);
    }
  }

  const hudCache = {
    hp: -1,
    score: '',
    wave: '',
    foes: '',
    best: '',
    dashWidth: '',
    dashStatus: '',
    chain: -1,
    wanted: -1,
  };

  function updateHUD() {
    if (hudCache.hp !== player.hp) {
      hudCache.hp = player.hp;
      const pips = healthBarEl.children;
      for (let i = 0; i < pips.length; i++) {
        pips[i].classList.toggle('empty', i >= player.hp);
      }
    }

    const dashRatio = player.getDashReadyRatio();
    const dashPct = `${Math.round(dashRatio * 100)}%`;
    if (hudCache.dashWidth !== dashPct) {
      hudCache.dashWidth = dashPct;
      dashMeterEl.style.width = dashPct;
    }
    const isReady = dashRatio >= 0.999;
    dashMeterEl.classList.toggle('cooldown', !isReady);

    const statusText = player.isDashing
      ? 'DASHING'
      : isReady
        ? player.isPoweredDash()
          ? 'CHAIN POWERED'
          : 'READY'
        : `${player.dashCooldown.toFixed(2)}s`;

    if (hudCache.dashStatus !== statusText) {
      hudCache.dashStatus = statusText;
      dashStatusEl.textContent = statusText;
      dashStatusEl.style.color = player.isDashing
        ? '#ffffff'
        : isReady
          ? player.isPoweredDash()
            ? C.COLORS.playerPowered
            : C.COLORS.player
          : '#c2a8d8';
    }

    const scoreStr = score.toLocaleString();
    if (hudCache.score !== scoreStr) {
      hudCache.score = scoreStr;
      scoreValueEl.textContent = scoreStr;
    }

    const waveStr =
      arena.level <= C.TOTAL_CAMPAIGN_LEVELS
        ? `${arena.level} / ${C.TOTAL_CAMPAIGN_LEVELS}`
        : `${arena.level}`;
    if (hudCache.wave !== waveStr) {
      hudCache.wave = waveStr;
      waveValueEl.textContent = waveStr;
    }

    const foesStr = String(arena.getRemainingCount(enemies));
    if (hudCache.foes !== foesStr) {
      hudCache.foes = foesStr;
      foesValueEl.textContent = foesStr;
    }

    const bestStr = bestScore.toLocaleString();
    if (hudCache.best !== bestStr) {
      hudCache.best = bestStr;
      bestValueEl.textContent = bestStr;
    }

    if (player.chainCount > 0) {
      chainBadgeEl.classList.remove('hidden');
      if (hudCache.chain !== player.chainCount) {
        hudCache.chain = player.chainCount;
        chainValueEl.textContent = `x${player.chainCount}`;
      }
      const timerRatio = Math.max(0, player.chainTimer / player.getChainWindow());
      chainTimerFillEl.style.width = `${Math.round(timerRatio * 100)}%`;
      chainBadgeEl.classList.toggle('pop', player.comboPopTimer > 0.1);
      chainBadgeEl.classList.toggle('frenzy', player.chainCount >= 4);
    } else if (hudCache.chain !== 0) {
      hudCache.chain = 0;
      chainBadgeEl.classList.add('hidden');
      chainBadgeEl.classList.remove('pop', 'frenzy');
    }

    // GTA 6 Wanted Stars (1-5 stars scaling with Level & active Chain)
    const wantedLevel =
      state === 'start'
        ? 0
        : Math.min(5, Math.max(1, Math.ceil(arena.level * 0.6) + Math.floor(player.chainCount / 2)));
    if (hudCache.wanted !== wantedLevel && wantedStarsEl) {
      hudCache.wanted = wantedLevel;
      const stars = wantedStarsEl.children;
      for (let i = 0; i < stars.length; i++) {
        stars[i].classList.toggle('active', i < wantedLevel);
      }
      wantedStarsEl.classList.toggle('heat', wantedLevel >= 3);
    }
  }

  function openTutorial() {
    startOverlay.classList.add('hidden');
    tutorialOverlay.classList.remove('hidden');
  }

  function closeTutorial() {
    tutorialOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
  }

  function beginWithIntro() {
    sound.init();
    sound.startBGM();
    state = 'intro';
    startOverlay.classList.add('hidden');
    tutorialOverlay.classList.add('hidden');
    sound.playIntro();
    intro.start(() => {
      startGame();
    });
  }

  function startGame() {
    sound.init();
    sound.startBGM();
    state = 'playing';
    score = 0;
    bestChain = 0;
    totalKills = 0;
    shakeTimer = 0;
    hitStopTimer = 0;
    hurtFlashTimer = 0;
    timingBanner = null;
    enemies = [];
    defeatedSprites = [];
    particles.clear();
    player.reset(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2);
    arena.reset();
    buildHealthPips();
    renderUpgradePills();

    startOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    powerupOverlay.classList.add('hidden');
    if (cameoPopupEl) cameoPopupEl.classList.add('hidden');
    updateHUD();
  }

  function showCameoPopup(completedLevel) {
    if (!cameoPopupEl) return;
    const cameo = CAMEOS[(completedLevel - 1) % CAMEOS.length];
    const quote = cameo.quotes[Math.floor(Math.random() * cameo.quotes.length)];
    cameoImgEl.src = cameo.img;
    cameoNameEl.textContent = `${cameo.name}  •  LVL ${completedLevel}`;
    cameoQuoteEl.textContent = quote;

    cameoPopupEl.classList.remove('hidden');
    if (cameoTimeoutId) clearTimeout(cameoTimeoutId);
    cameoTimeoutId = setTimeout(() => {
      cameoPopupEl.classList.add('hidden');
    }, 4800);
  }

  function renderUpgradePills() {
    if (!upgradePillsEl) return;
    upgradePillsEl.innerHTML = '';
    if (player.hasRomanCrown) {
      const crownPill = document.createElement('span');
      crownPill.className = 'upgrade-pill';
      crownPill.title = 'Roman Crown: Completed all 5 Levels!';
      crownPill.textContent = '👑 IMPERATOR';
      upgradePillsEl.appendChild(crownPill);
    }
    const counts = {};
    for (const id of player.upgrades) {
      counts[id] = (counts[id] || 0) + 1;
    }
    for (const [id, count] of Object.entries(counts)) {
      const def = C.POWERUPS.find((p) => p.id === id);
      if (!def) continue;
      const pill = document.createElement('span');
      pill.className = 'upgrade-pill';
      pill.title = `${def.name}: ${def.desc}`;
      pill.textContent = count > 1 ? `${def.icon}×${count}` : def.icon;
      upgradePillsEl.appendChild(pill);
    }
  }

  function showPowerupDraft(nextLevel) {
    state = 'powerup';
    pendingNextLevel = nextLevel;

    // Pick 3 unique random powerups
    const pool = [...C.POWERUPS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    draftedPowerups = pool.slice(0, 3);

    powerupSubEl.textContent = `Select 1 upgrade for Level ${nextLevel} (Keys 1 / 2 / 3). Arena threat scales with your build.`;
    powerupCardsEl.innerHTML = '';
    draftedPowerups.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'powerup-card';
      btn.innerHTML = `
        <span class="powerup-key">[${idx + 1}]</span>
        <span class="powerup-icon">${p.icon}</span>
        <span class="powerup-tag">${p.tag}</span>
        <span class="powerup-name">${p.name}</span>
        <span class="powerup-desc">${p.desc}</span>
      `;
      btn.addEventListener('click', () => selectPowerup(idx));
      powerupCardsEl.appendChild(btn);
    });

    powerupOverlay.classList.remove('hidden');
  }

  function selectPowerup(index) {
    if (state !== 'powerup' || !draftedPowerups[index]) return;
    const chosen = draftedPowerups[index];
    player.applyPowerup(chosen.id);
    sound.playHeal();
    buildHealthPips();
    renderUpgradePills();

    powerupOverlay.classList.add('hidden');
    state = 'playing';
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    arena.queueLevel(pendingNextLevel, player.upgrades.length);
    lastTime = performance.now();
    updateHUD();
  }

  function handleLevelComplete(completedLevel) {
    const clearBonus = Math.round(completedLevel * 250 * player.mods.scoreMult);
    score += clearBonus;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('dash_arena_best', String(bestScore));
    }

    if (player.heal(1)) {
      particles.spawnText(player.x, player.y - 26, '+1 HP', C.COLORS.healthOrb, 1.05);
    }
    particles.spawnText(
      C.ARENA_WIDTH / 2,
      C.ARENA_HEIGHT / 2 - 40,
      `MISSION PASSED • +${clearBonus}`,
      C.COLORS.player,
      1.3
    );
    particles.spawnText(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2 - 12, 'RESPECT +', '#ff4ecd', 1.1);

    arena.triggerPulse(C.ARENA_WIDTH / 2, C.ARENA_HEIGHT / 2, '#00f5d4', 600);
    arena.exciteCrowd(1.0);
    showCameoPopup(completedLevel);
    if (completedLevel === C.TOTAL_CAMPAIGN_LEVELS) {
      player.hasRomanCrown = true;
      renderUpgradePills();
      state = 'victory';
      victoryScoreEl.textContent = score.toLocaleString();
      victoryChainEl.textContent = `x${bestChain}`;
      updateHUD();
      victoryOverlay.classList.remove('hidden');
      return;
    }

    showPowerupDraft(completedLevel + 1);
  }

  function continueEndless() {
    victoryOverlay.classList.add('hidden');
    showPowerupDraft(C.TOTAL_CAMPAIGN_LEVELS + 1);
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      pauseOverlay.classList.add('hidden');
      lastTime = performance.now();
    }
  }

  function triggerGameOver() {
    state = 'gameover';
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('dash_arena_best', String(bestScore));
    }
    finalScoreEl.textContent = score.toLocaleString();
    finalWaveEl.textContent = String(arena.level);
    finalChainEl.textContent = `x${bestChain}`;
    finalKillsEl.textContent = String(totalKills);
    updateHUD();
    gameoverOverlay.classList.remove('hidden');
  }

  function addShake(magnitude, duration) {
    shakeMagnitude = Math.max(shakeMagnitude, magnitude);
    shakeTimer = Math.max(shakeTimer, duration);
  }

  // Swept segment-circle intersection so fast dashes never tunnel through enemies
  function segmentCircleIntersect(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      return Math.hypot(cx - x1, cy - y1) <= r;
    }
    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    return Math.hypot(cx - closestX, cy - closestY) <= r;
  }

  function handleCollisions() {
    // Health orb pickups
    for (let i = arena.orbs.length - 1; i >= 0; i--) {
      const orb = arena.orbs[i];
      if (Math.hypot(player.x - orb.x, player.y - orb.y) <= player.radius + orb.radius + 4) {
        if (player.heal(1)) {
          sound.playHeal();
          particles.spawnBurst(orb.x, orb.y, C.COLORS.healthOrb, 12, 160, 3);
          particles.spawnText(orb.x, orb.y - 10, '+1 HP', C.COLORS.healthOrb, 1.05);
          arena.orbs.splice(i, 1);
        }
      }
    }

    // Mid-level timed powerup pickups
    for (let i = arena.powerupDrops.length - 1; i >= 0; i--) {
      const drop = arena.powerupDrops[i];
      if (Math.hypot(player.x - drop.x, player.y - drop.y) <= player.radius + drop.radius + 6) {
        player.applyPowerup(drop.powerup.id);
        sound.playTiming('perfect');
        buildHealthPips();
        renderUpgradePills();
        arena.triggerPulse(drop.x, drop.y, '#00f5d4', 280);
        arena.exciteCrowd(0.5);
        particles.spawnMilestoneStarburst(drop.x, drop.y, '#ff4ecd');
        particles.spawnText(drop.x, drop.y - 14, `${drop.powerup.icon} ${drop.powerup.name}!`, '#00f5d4', 1.15);
        arena.powerupDrops.splice(i, 1);
      }
    }

    const dashLethal = player.isDashLethal();

    for (let i = enemies.length - 1; i >= 0; i--) {
      const enemy = enemies[i];
      if (!enemy.active) continue;

      const hitRadius = player.radius + enemy.radius;
      const collided = dashLethal
        ? segmentCircleIntersect(player.prevX, player.prevY, player.x, player.y, enemy.x, enemy.y, hitRadius + 3)
        : Math.hypot(player.x - enemy.x, player.y - enemy.y) <= hitRadius - 2;

      if (!collided) continue;

      if (dashLethal) {
        if (player.enemiesHitThisDash.has(enemy.id)) continue;
        player.enemiesHitThisDash.add(enemy.id);
        player.passesThisDash += 1;

        // Evaluate Dash Timing Accuracy: PERFECT / GREAT / GOOD
        const distAtPass = Math.hypot(player.prevX - enemy.x, player.prevY - enemy.y);
        let grade = 'good';
        if (
          enemy.inPerfectWindow ||
          player.dashElapsed <= C.PERFECT_TIME_WINDOW ||
          distAtPass <= C.PERFECT_DANGER_RADIUS + player.mods.perfectRadiusBonus + enemy.radius
        ) {
          grade = 'perfect';
        } else if (
          distAtPass <= C.GREAT_RADIUS + enemy.radius + player.radius ||
          player.dashElapsed <= C.GREAT_TIME_WINDOW
        ) {
          grade = 'great';
        }

        if (grade === 'perfect') {
          const perfectPts = Math.round((C.PERFECT_BONUS + player.mods.perfectScoreBonus) * player.mods.scoreMult);
          player.perfectDashActive = true;
          score += perfectPts;
          sound.playTiming('perfect');
          particles.spawnPerfectFlash(enemy.x, enemy.y);
          particles.spawnImpactSparks(enemy.x, enemy.y, player.dashDirX, player.dashDirY, '#00f5d4', 14);
          arena.triggerPulse(enemy.x, enemy.y, '#ff4ecd', 340);
          arena.exciteCrowd(0.55);
          particles.spawnText(player.x, player.y - 28, `PERFECT! +${perfectPts}`, '#ffbe3d', 1.3);
          timingBanner = { text: 'PERFECT', color: '#ffbe3d', timer: 0.75, maxTimer: 0.75 };
          hitStopTimer = 0.045;
          addShake(8, 0.14);
        } else if (grade === 'great') {
          const greatPts = Math.round(C.GREAT_BONUS * player.mods.scoreMult);
          score += greatPts;
          sound.playTiming('great');
          particles.spawnRing(enemy.x, enemy.y, '#2de2e6', 54, 2.5);
          particles.spawnText(player.x, player.y - 26, `GREAT! +${greatPts}`, '#2de2e6', 1.12);
          if (!timingBanner || timingBanner.text !== 'PERFECT') {
            timingBanner = { text: 'GREAT', color: '#2de2e6', timer: 0.6, maxTimer: 0.6 };
          }
          hitStopTimer = Math.max(hitStopTimer, 0.025);
        } else {
          const goodPts = Math.round(C.GOOD_BONUS * player.mods.scoreMult);
          score += goodPts;
          sound.playTiming('good');
          particles.spawnText(player.x, player.y - 24, `GOOD! +${goodPts}`, '#a8e6cf', 0.98);
          if (!timingBanner) {
            timingBanner = { text: 'GOOD', color: '#a8e6cf', timer: 0.5, maxTimer: 0.5 };
          }
        }

        const damage = player.isPoweredDash() || player.perfectDashActive ? 2 : 1;
        enemy.hp -= damage;
        enemy.hitFlash = 0.14;

        // Multi-pass cleave bonus for dashing cleanly through multiple enemies
        if (player.passesThisDash >= 2) {
          const passBonus = C.MULTI_PASS_BONUS * (player.passesThisDash - 1);
          score += passBonus;
          const passLabel =
            player.passesThisDash === 2
              ? `DOUBLE PASS! +${passBonus}`
              : player.passesThisDash === 3
                ? `TRIPLE CLEAVE! +${passBonus}`
                : `MEGA CLEAVE x${player.passesThisDash}! +${passBonus}`;
          particles.spawnText(enemy.x, enemy.y + 22, passLabel, '#2de2e6', 1.1);
        }

        if (enemy.hp <= 0) {
          // Dash kill!
          const chain = player.onDashKill();
          if (chain > bestChain) bestChain = chain;
          totalKills += 1;

          const mult = Math.min(C.CHAIN_MAX_MULT, chain);
          const pts = Math.round(enemy.score * mult * player.mods.scoreMult);
          score += pts;
          if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('dash_arena_best', String(bestScore));
          }

          sound.playKill(chain);
          arena.exciteCrowd(0.28 + Math.min(0.4, chain * 0.08));
          particles.spawnDefeatShatter(
            enemy.x,
            enemy.y,
            enemy.color,
            player.dashDirX,
            player.dashDirY,
            enemy.radius
          );
          particles.spawnDefeatExplosion(enemy.x, enemy.y, enemy.color, enemy.radius);
          particles.spawnImpactSparks(
            enemy.x,
            enemy.y,
            player.dashDirX,
            player.dashDirY,
            C.COLORS.player,
            10
          );
          const label = chain >= 2 ? `CHAIN x${chain}! +${pts}` : `+${pts}`;
          const labelColor =
            chain >= 4 ? '#ff2e88' : chain >= C.POWERED_CHAIN_THRESHOLD ? C.COLORS.playerPowered : '#ffffff';
          particles.spawnText(enemy.x, enemy.y - 12, label, labelColor, chain >= 2 ? 1.15 : 0.95);

          // Chain tier milestone rewards
          if (chain === 3) {
            score += 100;
            arena.triggerPulse(player.x, player.y, '#00f5d4', 300);
            particles.spawnText(player.x, player.y - 38, 'FRENZY! +100', '#ffbe3d', 1.15);
          } else if (chain === 4) {
            score += 150;
            arena.triggerPulse(player.x, player.y, '#ff4ecd', 360);
            particles.spawnText(player.x, player.y - 38, 'HYPER SPEED! +150', '#ff2e88', 1.2);
          } else if (chain > 0 && chain % 5 === 0) {
            arena.triggerPulse(player.x, player.y, '#00f5d4', 520);
            particles.spawnMilestoneStarburst(player.x, player.y, '#ffbe3d');
            if (player.heal(1)) {
              sound.playHeal();
              particles.spawnText(player.x, player.y - 42, `CHAIN x${chain}! +1 HP`, '#2ed573', 1.3);
            } else {
              score += 500;
              particles.spawnText(player.x, player.y - 42, `CHAIN x${chain}! +500`, '#ffbe3d', 1.3);
            }
          }

          arena.maybeSpawnHealthOrb(enemy.x, enemy.y, enemy.type === 'armored');
          const deathAnim = new DA.SpriteAnimator(DA.SpriteBank.enemies[enemy.type]);
          deathAnim.play('defeat', { forceRestart: true, lock: true });
          defeatedSprites.push({
            x: enemy.x,
            y: enemy.y,
            angle: Math.atan2(enemy.vy, enemy.vx),
            animator: deathAnim,
          });
          enemies.splice(i, 1);

          hitStopTimer = Math.max(hitStopTimer, 0.03);
          addShake(chain >= 3 ? 7 : 4.5, 0.12);
        } else {
          // Slice cleanly through Armored enemy without pushing it away
          sound.playArmorHit();
          enemy.vx *= 0.25;
          enemy.vy *= 0.25;
          arena.triggerPulse(enemy.x, enemy.y, '#a55eea', 190);
          particles.spawnBurst(enemy.x, enemy.y, '#e0b3ff', 12, 180, 3);
          particles.spawnImpactSparks(enemy.x, enemy.y, player.dashDirX, player.dashDirY, '#ffffff', 12);
          particles.spawnText(enemy.x, enemy.y - 14, 'AEGIS CRACKED!', '#e0b3ff', 0.98);
          addShake(4, 0.1);
        }
      } else {
        // Player took contact damage
        const hadChain = player.chainCount;
        if (player.takeDamage(1)) {
          sound.playHurt();
          hurtFlashTimer = 0.25;
          arena.triggerPulse(player.x, player.y, C.COLORS.playerHurt, 280);
          particles.spawnBurst(player.x, player.y, C.COLORS.playerHurt, 20, 260, 4);
          particles.spawnImpactSparks(player.x, player.y, player.x - enemy.x, player.y - enemy.y, '#ff3b5c', 12);
          particles.spawnRing(player.x, player.y, C.COLORS.playerHurt, 56, 3);
          particles.spawnText(player.x, player.y - 14, '-1 HP', C.COLORS.playerHurt, 1.15);
          if (hadChain >= 2) {
            particles.spawnText(player.x, player.y - 34, 'CHAIN BROKEN!', '#ff4757', 1.1);
          }
          addShake(9, 0.22);

          // Knockback enemy away from player
          const kx = enemy.x - player.x;
          const ky = enemy.y - player.y;
          const kLen = Math.hypot(kx, ky) || 1;
          enemy.vx = (kx / kLen) * 260;
          enemy.vy = (ky / kLen) * 260;

          if (player.hp <= 0) {
            state = 'dying';
            return;
          }
        }
      }
    }
  }

  function update(dt) {
    if (hurtFlashTimer > 0) {
      hurtFlashTimer = Math.max(0, hurtFlashTimer - dt);
    }

    if (timingBanner) {
      timingBanner.timer -= dt;
      if (timingBanner.timer <= 0) timingBanner = null;
    }

    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      if (shakeTimer === 0) shakeMagnitude = 0;
    }

    if (hitStopTimer > 0) {
      hitStopTimer -= dt;
      particles.update(dt * 0.35);
      return;
    }

    player.update(dt, input, particles, sound, arena);
    arena.update(dt, player, enemies, sound, handleLevelComplete);

    for (const enemy of enemies) {
      enemy.update(dt, player, enemies, arena);
    }

    handleCollisions();
    particles.update(dt);
    updateDefeatedSprites(dt);
    updateHUD();
  }

  function updateDefeatedSprites(dt) {
    for (let i = defeatedSprites.length - 1; i >= 0; i--) {
      const ds = defeatedSprites[i];
      ds.animator.update(dt);
      if (ds.animator.finished) {
        defeatedSprites.splice(i, 1);
      }
    }
  }

  function render() {
    if (state === 'intro') {
      intro.draw(ctx);
      return;
    }

    ctx.save();
    if (shakeTimer > 0 && shakeMagnitude > 0) {
      const sx = (Math.random() - 0.5) * 2 * shakeMagnitude;
      const sy = (Math.random() - 0.5) * 2 * shakeMagnitude;
      ctx.translate(sx, sy);
    }

    arena.drawBackground(ctx);
    arena.drawObstacles(ctx);
    arena.drawOrbs(ctx);
    particles.draw(ctx);

    for (const ds of defeatedSprites) {
      ds.animator.draw(ctx, ds.x, ds.y, ds.angle, 1);
    }

    for (const enemy of enemies) {
      enemy.draw(ctx);
    }

    player.draw(ctx);
    arena.drawLevelBanner(ctx);
    drawTimingBanner(ctx);
    drawDynamicCombo(ctx);
    drawHurtVignette(ctx);
    ctx.restore();
  }

  function drawTimingBanner(ctx) {
    if (!timingBanner) return;
    const progress = timingBanner.timer / timingBanner.maxTimer;
    const scale = progress > 0.8 ? 1 + (1 - progress) * 1.1 : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 1.8);
    ctx.translate(C.ARENA_WIDTH / 2, 42);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = '900 22px "Cascadia Code", Consolas, monospace';
    ctx.shadowBlur = 14;
    ctx.shadowColor = timingBanner.color;
    ctx.fillStyle = timingBanner.color;
    ctx.fillText(timingBanner.text, 0, 0);
    ctx.restore();
  }

  function drawDynamicCombo(ctx) {
    if (state !== 'playing' || player.chainCount < 2) return;

    const count = player.chainCount;
    const ratio = Math.max(0, player.chainTimer / player.getChainWindow());
    const popScale = player.comboPopTimer > 0 ? 1 + (player.comboPopTimer / 0.22) * 0.32 : 1;
    const urgent = ratio < 0.3 && Math.floor(player.chainTimer * 14) % 2 === 0;

    let color = C.COLORS.player;
    let tierName = 'CHAIN';
    if (count >= 5) {
      color = '#ffffff';
      tierName = 'UNSTOPPABLE';
    } else if (count >= 4) {
      color = '#ff2e88';
      tierName = 'HYPER';
    } else if (count >= 3) {
      color = '#ffbe3d';
      tierName = 'FRENZY';
    } else {
      color = '#ffbe3d';
      tierName = 'OVERCHARGED';
    }

    const cx = C.ARENA_WIDTH - 96;
    const cy = 62;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';

    ctx.shadowBlur = 18;
    ctx.shadowColor = count >= 4 ? '#ff2e88' : '#ffbe3d';
    ctx.fillStyle = urgent ? '#ff4757' : color;
    ctx.font = '900 34px "Cascadia Code", Consolas, monospace';
    ctx.fillText(`x${count}`, 0, 0);

    ctx.shadowBlur = 0;
    ctx.font = '800 10px "Cascadia Code", Consolas, monospace';
    ctx.fillStyle = color;
    ctx.fillText(tierName, 0, 14);

    // Decay bar right under dynamic combo
    const barW = 86;
    const barH = 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(-barW / 2, 20, barW, barH);
    ctx.fillStyle = urgent ? '#ff4757' : color;
    ctx.fillRect(-barW / 2, 20, barW * ratio, barH);

    ctx.restore();
  }

  function drawHurtVignette(ctx) {
    if (hurtFlashTimer <= 0) return;
    const alpha = (hurtFlashTimer / 0.25) * 0.28;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 71, 87, ${alpha * 2.5})`;
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, C.ARENA_WIDTH, C.ARENA_HEIGHT);
    ctx.restore();
  }

  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const rawDt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    const dt = Math.min(rawDt, 0.05);

    if (state === 'intro') {
      intro.update(dt);
    } else if (state === 'playing') {
      update(dt);
    } else if (state === 'dying') {
      player.animator.update(dt);
      particles.update(dt);
      updateDefeatedSprites(dt);
      if (player.animator.finished) {
        triggerGameOver();
      }
    }
    render();
    requestAnimationFrame(loop);
  }

  // Input Listeners
  window.addEventListener('keydown', (e) => {
    const code = e.code;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'KeyW' || code === 'ArrowUp') input.up = true;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = true;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = true;

    if (code === 'Space' && !e.repeat) {
      if (state === 'playing') {
        player.queueDash();
      } else if (state === 'intro') {
        intro.skip();
      } else if (state === 'start') {
        beginWithIntro();
      } else if (state === 'gameover') {
        startGame();
      }
    }

    if ((code === 'KeyP' || code === 'Escape') && !e.repeat) {
      if (state === 'playing' || state === 'paused') {
        togglePause();
      }
    }

    if (code === 'KeyM' && !e.repeat) {
      const muted = sound.toggleMute();
      muteBtn.textContent = muted ? '🔇' : '🔊';
    }

    if (code === 'Enter' && !e.repeat) {
      if (state === 'intro') {
        intro.skip();
      } else if (state === 'start') {
        beginWithIntro();
      } else if (state === 'gameover') {
        startGame();
      }
    }

    if (state === 'powerup' && !e.repeat) {
      if (code === 'Digit1') selectPowerup(0);
      else if (code === 'Digit2') selectPowerup(1);
      else if (code === 'Digit3') selectPowerup(2);
    }
  });

  canvas.addEventListener('click', () => {
    if (state === 'intro') {
      intro.skip();
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'KeyW' || code === 'ArrowUp') input.up = false;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = false;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = false;
  });

  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
  });

  startBtn.addEventListener('click', beginWithIntro);
  if (tutorialBtn) tutorialBtn.addEventListener('click', openTutorial);
  if (tutorialStartBtn) tutorialStartBtn.addEventListener('click', beginWithIntro);
  if (tutorialBackBtn) tutorialBackBtn.addEventListener('click', closeTutorial);
  resumeBtn.addEventListener('click', togglePause);
  restartPauseBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);
  endlessBtn.addEventListener('click', continueEndless);
  restartVictoryBtn.addEventListener('click', startGame);
  pauseBtn.addEventListener('click', togglePause);
  muteBtn.addEventListener('click', () => {
    sound.init();
    const muted = sound.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  if (bgmFileInput) {
    bgmFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        sound.init();
        sound.loadCustomBGM(file);
        if (radioStationEl) {
          const cleanName = file.name.replace(/\.[^/.]+$/, '').toUpperCase();
          radioStationEl.textContent = `📻 ${cleanName}`;
          radioStationEl.title = cleanName;
        }
      }
    });
  }

  // Initialize
  setupCanvas();
  buildHealthPips();
  updateHUD();
  requestAnimationFrame(loop);
})();
