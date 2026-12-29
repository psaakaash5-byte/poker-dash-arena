(function () {
  'use strict';

  window.DashArena = window.DashArena || {};

  window.DashArena.CONSTANTS = {
    ARENA_WIDTH: 1120,
    ARENA_HEIGHT: 680,
    WALL_PADDING: 18,

    // Player
    PLAYER_RADIUS: 15,
    PLAYER_MAX_HP: 5,
    PLAYER_MOVE_SPEED: 325,
    PLAYER_ACCEL: 3800,
    PLAYER_FRICTION: 3600,
    PLAYER_INVULN_TIME: 1.05, // After taking damage

    // Dash
    DASH_SPEED: 1220,
    DASH_DURATION: 0.135, // short, high-speed burst (~165px)
    DASH_COOLDOWN: 0.78, // seconds when no kill is made
    DASH_KILL_COOLDOWN: 0.05, // near-instant reset on dash kill for chaining
    DASH_BUFFER_TIME: 0.15, // input buffer for responsive chaining
    DASH_END_GRACE: 0.08, // brief post-dash immunity/exit grace

    // Perfect Timing & Multi-Pass
    PERFECT_DANGER_RADIUS: 68, // close-call intercept radius
    PERFECT_BONUS: 200,
    MULTI_PASS_BONUS: 150,

    // Chain Combo
    CHAIN_WINDOW: 2.5, // seconds to keep chain alive
    CHAIN_MAX_MULT: 12,
    POWERED_CHAIN_THRESHOLD: 2, // Chain >= 2 one-shots Armored enemies

    // 5 Progressive Levels (plus Endless Overdrive beyond Level 5)
    TOTAL_CAMPAIGN_LEVELS: 5,
    LEVELS: [
      {
        level: 1,
        name: 'PROVING GROUNDS',
        subtitle: 'Dash through Rushers to chain kills',
        speedScale: 0.92,
        spawnInterval: 0.62,
        composition: { rusher: 6, flanker: 2, lancer: 0, armored: 0 },
      },
      {
        level: 2,
        name: 'FLANKER SWARM',
        subtitle: 'Orbiting Flankers cut off your escape',
        speedScale: 1.02,
        spawnInterval: 0.5,
        composition: { rusher: 6, flanker: 5, lancer: 0, armored: 0 },
      },
      {
        level: 3,
        name: 'LANCER CROSSFIRE',
        subtitle: 'Counter-dash Lancers during their telegraph',
        speedScale: 1.1,
        spawnInterval: 0.44,
        composition: { rusher: 5, flanker: 5, lancer: 4, armored: 0 },
      },
      {
        level: 4,
        name: 'IRON PHALANX',
        subtitle: 'Build Chain x2+ to shatter Armored foes',
        speedScale: 1.18,
        spawnInterval: 0.38,
        composition: { rusher: 5, flanker: 5, lancer: 4, armored: 3 },
      },
      {
        level: 5,
        name: 'APEX OVERDRIVE',
        subtitle: 'Survive the final gauntlet',
        speedScale: 1.28,
        spawnInterval: 0.31,
        composition: { rusher: 6, flanker: 6, lancer: 5, armored: 5 },
      },
    ],

    // Enemies
    SPAWN_TELEGRAPH_TIME: 0.85,
    ENEMY_TYPES: {
      rusher: {
        name: 'Rusher',
        radius: 14,
        speed: 175,
        hp: 1,
        score: 100,
        color: '#ff4757',
        glow: 'rgba(255, 71, 87, 0.45)',
      },
      flanker: {
        name: 'Flanker',
        radius: 13,
        speed: 205,
        hp: 1,
        score: 140,
        color: '#ff9f43',
        glow: 'rgba(255, 159, 67, 0.45)',
      },
      lancer: {
        name: 'Lancer',
        radius: 15,
        speed: 140,
        hp: 1,
        score: 180,
        color: '#ff2e88',
        glow: 'rgba(255, 46, 136, 0.5)',
        telegraphTime: 0.55,
        lungeSpeed: 640,
        lungeDuration: 0.24,
        lungeCooldown: 2.2,
      },
      armored: {
        name: 'Armored',
        radius: 20,
        speed: 118,
        hp: 2,
        score: 260,
        color: '#a55eea',
        glow: 'rgba(165, 94, 234, 0.45)',
      },
    },

    COLORS: {
      bg: '#090d16',
      grid: 'rgba(45, 226, 230, 0.055)',
      gridAccent: 'rgba(45, 226, 230, 0.12)',
      wall: '#1b2840',
      player: '#2de2e6',
      playerPowered: '#ffbe3d',
      playerHurt: '#ff4757',
      healthOrb: '#2ed573',
    },
  };
})();
