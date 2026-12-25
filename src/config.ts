export const CFG = {
  gameUrl: 't.me/sani_game_bot/sanki', // ссылка на бота, напр. 'https://t.me/my_sled_bot/play'
  speed: { start: 14, max: 32, accel: 0.25, boost: 1.35, boostTime: 3 },
  steer: { max: 18, halfWidth: 7, dragFactor: 1.6 },
  hp: { max: 100, tree: 35, rock: 25, snowman: 15, badLanding: 20, medkit: 30, invuln: 1 },
  jump: { velocity: 12, gravity: 18, spin: 9, tolerance: 30, turnsPerScreen: 1.8, trickPoints: 100 },
  terrain: { bend: 6, ridge: 1.1, ridgeEvery: 90, drift: 12, slopeBoost: 16 },
  spawn: { row: 14, far: 150, corridor: 2.4, medkitChance: 0.08, rampChance: 0.09, clearAfterRamp: 3 },
};
