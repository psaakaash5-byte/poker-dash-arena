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
    PLAYER_MOVE_SPEED: 310,
    PLAYER_ACCEL: 2400,
    PLAYER_FRICTION: 1800,
    PLAYER_INVULN_TIME: 1.05, // After taking damage

    // Dash
    DASH_SPEED: 980,
    DASH_DURATION: 0.16, // seconds
    DASH_COOLDOWN: 0.85, // seconds when no kill is made
    DASH_KILL_COOLDOWN: 0.06, // near-instant reset on dash kill for chaining!
    DASH_BUFFER_TIME: 0.14, // input buffer for super responsive chaining
    DASH_END_GRACE: 0.04, // brief lingering kill/invuln grace at dash end

    // Chain Combo
    CHAIN_WINDOW: 2.4, // seconds to keep chain alive
    CHAIN_MAX_MULT: 12,
    POWERED_CHAIN_THRESHOLD: 2, // Chain >= 2 one-shots Armored enemies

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
