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
    PERFECT_DANGER_RADIUS: 56, // point-blank perfect intercept radius
    GREAT_RADIUS: 90,
    PERFECT_TIME_WINDOW: 0.048, // first 48ms of dash
    GREAT_TIME_WINDOW: 0.095, // 48ms - 95ms of dash
    PERFECT_BONUS: 250,
    GREAT_BONUS: 120,
    GOOD_BONUS: 50,
    MULTI_PASS_BONUS: 150,

    // Chain Combo
    CHAIN_WINDOW: 2.5, // seconds to keep chain alive
    CHAIN_MAX_MULT: 12,
    POWERED_CHAIN_THRESHOLD: 2, // Chain >= 2 one-shots Armored enemies

    POWERUPS: [
      {
        id: 'turbo_cd',
        name: 'TURBO COOLDOWN',
        tag: 'DASH',
        desc: '-18% Dash Cooldown when missing a kill',
        icon: '⚡',
      },
      {
        id: 'extended_blade',
        name: 'EXTENDED BLADE',
        tag: 'REACH',
        desc: '+18% Dash Distance & Duration',
        icon: '🗡️',
      },
      {
        id: 'quickstep',
        name: 'QUICKSTEP',
        tag: 'SPEED',
        desc: '+12% Base Movement Speed',
        icon: '💨',
      },
      {
        id: 'combo_keeper',
        name: 'COMBO KEEPER',
        tag: 'CHAIN',
        desc: '+0.7s Chain Combo Window',
        icon: '🔥',
      },
      {
        id: 'perfect_eye',
        name: 'VICE REFLEX',
        tag: 'TIMING',
        desc: '+24px Perfect Dash Window & +100 Perfect Bonus',
        icon: '🎯',
      },
      {
        id: 'high_stakes',
        name: 'HIGH STAKES',
        tag: 'SCORE',
        desc: '+25% Score Multiplier on all kills',
        icon: '💎',
      },
      {
        id: 'vitality',
        name: 'VITALITY',
        tag: 'SURVIVAL',
        desc: '+1 Max HP & restore +1 HP immediately',
        icon: '❤️',
      },
    ],

    // 5 Progressive Levels (plus Endless Overdrive beyond Level 5)
    TOTAL_CAMPAIGN_LEVELS: 5,
    LEVELS: [
      {
        level: 1,
        name: 'PROVING GROUNDS',
        subtitle: 'Dash through Pursuers to chain kills',
        speedScale: 0.92,
        spawnInterval: 0.62,
        composition: { rusher: 6, flanker: 2, phantom: 0, lancer: 0, armored: 0 },
        obstacles: [],
        theme: {
          bg: '#0c081c',
          grid: 'rgba(0, 245, 212, 0.06)',
          gridAccent: 'rgba(255, 78, 205, 0.16)',
          border: 'rgba(0, 245, 212, 0.6)',
          suit: '♠',
          pattern: 'square',
        },
      },
      {
        level: 2,
        name: 'FLANKER SWARM',
        subtitle: 'Fast Flankers & unpredictable Phantoms',
        speedScale: 1.02,
        spawnInterval: 0.5,
        composition: { rusher: 5, flanker: 5, phantom: 2, lancer: 0, armored: 0 },
        obstacles: [
          { x: 250, y: 270, w: 42, h: 140 },
          { x: 828, y: 270, w: 42, h: 140 },
        ],
        theme: {
          bg: '#160921',
          grid: 'rgba(255, 78, 205, 0.065)',
          gridAccent: 'rgba(255, 154, 82, 0.18)',
          border: 'rgba(255, 78, 205, 0.65)',
          suit: '♥',
          pattern: 'diamond',
        },
      },
      {
        level: 3,
        name: 'LANCER CROSSFIRE',
        subtitle: 'Counter-dash Lancers during their telegraph',
        speedScale: 1.1,
        spawnInterval: 0.44,
        composition: { rusher: 4, flanker: 4, phantom: 3, lancer: 4, armored: 0 },
        obstacles: [
          { x: 210, y: 150, w: 80, h: 40 },
          { x: 830, y: 150, w: 80, h: 40 },
          { x: 210, y: 490, w: 80, h: 40 },
          { x: 830, y: 490, w: 80, h: 40 },
        ],
        theme: {
          bg: '#0a1220',
          grid: 'rgba(0, 245, 212, 0.065)',
          gridAccent: 'rgba(255, 123, 84, 0.2)',
          border: 'rgba(255, 123, 84, 0.68)',
          suit: '♦',
          pattern: 'cross',
        },
      },
      {
        level: 4,
        name: 'IRON PHALANX',
        subtitle: 'Build Chain x2+ to shatter Armored foes',
        speedScale: 1.18,
        spawnInterval: 0.38,
        composition: { rusher: 4, flanker: 4, phantom: 3, lancer: 4, armored: 3 },
        obstacles: [
          { x: 360, y: 220, w: 42, h: 240 },
          { x: 718, y: 220, w: 42, h: 240 },
          { x: 150, y: 120, w: 56, h: 56 },
          { x: 914, y: 504, w: 56, h: 56 },
        ],
        theme: {
          bg: '#130826',
          grid: 'rgba(176, 85, 255, 0.075)',
          gridAccent: 'rgba(0, 245, 212, 0.2)',
          border: 'rgba(176, 85, 255, 0.72)',
          suit: '♣',
          pattern: 'heavy',
        },
      },
      {
        level: 5,
        name: 'APEX OVERDRIVE',
        subtitle: 'Survive the final gauntlet',
        speedScale: 1.28,
        spawnInterval: 0.31,
        composition: { rusher: 5, flanker: 5, phantom: 4, lancer: 5, armored: 5 },
        obstacles: [
          { x: 240, y: 150, w: 96, h: 36 },
          { x: 784, y: 150, w: 96, h: 36 },
          { x: 240, y: 494, w: 96, h: 36 },
          { x: 784, y: 494, w: 96, h: 36 },
          { x: 390, y: 280, w: 36, h: 120 },
          { x: 694, y: 280, w: 36, h: 120 },
        ],
        theme: {
          bg: '#1b0920',
          grid: 'rgba(255, 154, 82, 0.08)',
          gridAccent: 'rgba(255, 78, 205, 0.24)',
          border: 'rgba(255, 154, 82, 0.85)',
          suit: '♠',
          pattern: 'overdrive',
        },
      },
    ],

    // Enemies
    SPAWN_TELEGRAPH_TIME: 0.85,
    ENEMY_TYPES: {
      rusher: {
        name: 'Rusher',
        powerTier: 1,
        powerName: 'Pack Surge',
        spawnTime: 0.85,
        radius: 14,
        speed: 175,
        hp: 1,
        score: 100,
        color: '#ff4757',
        glow: 'rgba(255, 71, 87, 0.45)',
      },
      flanker: {
        name: 'Flanker',
        powerTier: 2,
        powerName: 'Slipstream',
        spawnTime: 0.85,
        radius: 12,
        speed: 255,
        hp: 1,
        score: 150,
        color: '#ff9f43',
        glow: 'rgba(255, 159, 67, 0.5)',
      },
      phantom: {
        name: 'Phantom',
        powerTier: 3,
        powerName: 'Phase Juke',
        spawnTime: 0.95,
        radius: 14,
        speed: 195,
        hp: 1,
        score: 175,
        color: '#00d2d3',
        glow: 'rgba(0, 210, 211, 0.55)',
      },
      lancer: {
        name: 'Lancer',
        powerTier: 4,
        powerName: 'Laser Lunge',
        spawnTime: 1.6, // 2..1 countdown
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
        powerTier: 5,
        powerName: 'Aegis Plating',
        spawnTime: 2.4, // 3..2..1 countdown
        radius: 20,
        speed: 118,
        hp: 2,
        score: 260,
        color: '#a55eea',
        glow: 'rgba(165, 94, 234, 0.45)',
      },
    },

    COLORS: {
      bg: '#0c081c',
      grid: 'rgba(0, 245, 212, 0.06)',
      gridAccent: 'rgba(255, 78, 205, 0.16)',
      wall: '#271242',
      player: '#00f5d4',
      playerPowered: '#ff4ecd',
      playerHurt: '#ff3b5c',
      healthOrb: '#00f5d4',
    },
  };
})();
