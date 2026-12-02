export const LEVEL_METADATA = [
  {
    id: 'level-01',
    number: 1,
    name: 'The First Drop',
    difficulty: 'Easy',
    basePoints: 1000,
    parTime: 35,
    starThresholds: [1000, 1750, 2150],
    maxWaterLost: 20,
    maxOverflow: 99,
    nextLevelId: 'level-02'
  },
  {
    id: 'level-02',
    number: 2,
    name: 'Twin Terraces',
    difficulty: 'Easy',
    basePoints: 1200,
    parTime: 55,
    starThresholds: [1200, 1950, 2350],
    maxWaterLost: 24,
    maxOverflow: 99,
    nextLevelId: 'level-03'
  },
  {
    id: 'level-03',
    number: 3,
    name: 'The Branch Maze',
    difficulty: 'Medium',
    basePoints: 1450,
    parTime: 50,
    starThresholds: [1450, 2150, 2600],
    maxWaterLost: 26,
    maxOverflow: 99,
    nextLevelId: 'level-04'
  },
  {
    id: 'level-04',
    number: 4,
    name: 'The Golden Circuit',
    difficulty: 'Medium',
    basePoints: 1650,
    parTime: 65,
    starThresholds: [1650, 2350, 2800],
    maxWaterLost: 20,
    maxOverflow: 2,
    nextLevelId: 'level-05'
  },
  {
    id: 'level-05',
    number: 5,
    name: 'The Master Bonsai',
    difficulty: 'Hard',
    basePoints: 2000,
    parTime: 85,
    starThresholds: [2000, 2750, 3250],
    maxWaterLost: 22,
    maxOverflow: 3,
    nextLevelId: null
  }
];

export const ACHIEVEMENT_DEFS = [
  { id: 'first_drop', title: 'First Drop', description: 'Complete Level 01 — The First Drop.' },
  { id: 'perfect_rebound', title: 'Perfect Rebound', description: 'Complete any level with >= 90% water efficiency.' },
  { id: 'water_saver', title: 'Water Saver', description: 'Complete any level without losing a water parcel.' },
  { id: 'efficient_engineer', title: 'Efficient Engineer', description: 'Complete a level with >= 45% energy remaining.' },
  { id: 'master_gardener', title: 'Master Gardener', description: 'Earn 3 stars on at least 3 levels.' },
  { id: 'five_level_champion', title: 'Five-Level Champion', description: 'Complete all five bonsai garden levels.' }
];

export function getLevelMeta(levelId) {
  return LEVEL_METADATA.find((l) => l.id === levelId) || null;
}

/**
 * Server-side authoritative score & star computation from verified gameplay telemetry.
 * Prevents trusting arbitrary client-submitted scores.
 */
export function computeVerifiedScore(levelId, telemetry) {
  const meta = getLevelMeta(levelId);
  if (!meta) return null;

  const waterEfficiency = Math.max(0, Math.min(1, (telemetry.waterEfficiencyPct ?? 0) / 100));
  const energyRatio = Math.max(0, Math.min(1, (telemetry.energyRemainingPct ?? 0) / 100));
  const timeTaken = Math.max(1, telemetry.timeTakenSec ?? meta.parTime);
  const overflowCount = Math.max(0, telemetry.overflowCount ?? 0);
  const prunesUsed = Math.max(0, telemetry.prunesUsed ?? 0);

  const timeBonusRatio = Math.max(0, Math.min(1, (meta.parTime * 1.6 - timeTaken) / meta.parTime));
  const pruningBonusRatio = Math.max(0, 1 - prunesUsed * 0.35);

  const waterBonus = Math.round(waterEfficiency * 700);
  const energyBonus = Math.round(energyRatio * 450);
  const timeBonus = Math.round(timeBonusRatio * 350);
  const pruningBonus = Math.round(pruningBonusRatio * 200);
  const overflowPenalty = overflowCount * 75;

  const score = Math.max(
    100,
    meta.basePoints + waterBonus + energyBonus + timeBonus + pruningBonus - overflowPenalty
  );

  let stars = 1;
  if (score >= meta.starThresholds[2]) stars = 3;
  else if (score >= meta.starThresholds[1]) stars = 2;

  return { score, stars };
}
