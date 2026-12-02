export const GAME_CONFIG = Object.freeze({
  GAME_ID: 'G1707',
  GAME_NAME: 'Bonsai Archimedes',
  WORLD_WIDTH: 540,
  WORLD_HEIGHT: 960,
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.1,
  MAX_SUBSTEPS_PER_FRAME: 6,
  GRAVITY: 420,
  AIR_DRAG: 0.04,
  MAX_PARCEL_SPEED: 640,
  PARCEL_RADIUS: 6.5,
  PARCEL_MASS: 1,
  MAX_PARTICLES: 160,
  MAX_FALLING_LEAVES: 18,
  PUMP_SPEED_OPTIONS: [0.7, 1.0, 1.35],
  DEFAULT_BUMPER_RESTITUTION: 0.86,
  DEFAULT_BUMPER_FRICTION: 0.02,
  ACHIEVEMENTS: [
    {
      id: 'first_drop',
      title: 'First Drop',
      description: 'Complete Level 01 — The First Drop.'
    },
    {
      id: 'perfect_rebound',
      title: 'Perfect Rebound',
      description: 'Complete any level with at least 90% water efficiency.'
    },
    {
      id: 'water_saver',
      title: 'Water Saver',
      description: 'Complete any level without losing a single water parcel.'
    },
    {
      id: 'efficient_engineer',
      title: 'Efficient Engineer',
      description: 'Complete a level with at least 45% energy remaining.'
    },
    {
      id: 'master_gardener',
      title: 'Master Gardener',
      description: 'Earn 3 stars on at least 3 levels.'
    },
    {
      id: 'five_level_champion',
      title: 'Five-Level Champion',
      description: 'Master all five bonsai garden terraces.'
    }
  ]
});
