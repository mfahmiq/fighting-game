/* config.js — every tunable number and the two fighter definitions. */

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Knight',
    colour: '#ff7a1a',
    dark: '#c33d00',
    trim: '#ffd23e',
    skin: '#f2b28c',
    height: 168,
    width: 62,
    walkSpeed: 3.4,
    jumpSpeed: 12.5,
    style: 'rushdown',
    moves: {
      jab:     { reach: 78,  damage: 5,  startup: 4,  active: 3, recovery: 8,  hitstop: 4, knock: 2.5, meter: 8 },
      kick:    { reach: 112, damage: 9,  startup: 9,  active: 4, recovery: 16, hitstop: 7, knock: 5.5, meter: 12 },
      special: { reach: 0,   damage: 11, startup: 12, active: 2, recovery: 20, hitstop: 6, knock: 4,   meter: -25, projectile: 'fireball' },
    },
  },
  nessa: {
    id: 'nessa',
    name: 'NESSA',
    title: 'the Tidecaller',
    colour: '#22b8e6',
    dark: '#0b5e8a',
    trim: '#b8f3ff',
    skin: '#e8c9a8',
    height: 158,
    width: 52,
    walkSpeed: 3.1,
    jumpSpeed: 13.0,
    style: 'zoner',
    moves: {
      jab:     { reach: 70,  damage: 4,  startup: 3,  active: 3, recovery: 7,  hitstop: 4, knock: 2.0, meter: 8 },
      kick:    { reach: 104, damage: 8,  startup: 8,  active: 4, recovery: 15, hitstop: 7, knock: 5.0, meter: 12 },
      special: { reach: 0,   damage: 10, startup: 11, active: 2, recovery: 19, hitstop: 6, knock: 4,   meter: -25, projectile: 'iceshard' },
    },
  },
};

export const PROJECTILES = {
  fireball: { speed: 7.5, radius: 16, colour: '#ff8c1a', core: '#ffe27a', damage: 11 },
  iceshard: { speed: 8.5, radius: 14, colour: '#37c8f2', core: '#dff8ff', damage: 10 },
};
