/**
 * Computes deterministic level score, efficiency metrics, and 1-3 star rating.
 * Mirrors the backend validation formula for cheat-resistant parity.
 */
export class ScoringSystem {
  calculateResult(state) {
    const cfg = state.levelConfig;
    const totalCollected = state.getTotalCollectedWater();
    const totalRequired = Math.max(1, state.getTotalRequiredWater());
    const waterUsed = Math.max(1, totalCollected + state.waterLost);

    const waterEfficiency = Math.min(1, totalCollected / Math.max(totalRequired, waterUsed));
    const energyRatio = state.maxEnergy > 0 ? Math.max(0, state.energy / state.maxEnergy) : 1;
    const pruningUnusedRatio =
      state.maxPruningCharges > 0
        ? Math.max(0, state.pruningCharges / state.maxPruningCharges)
        : 1;

    const parTime = cfg.scoring?.parTime ?? 45;
    const timeBonusRatio = Math.max(0, Math.min(1, (parTime * 1.6 - state.elapsedTime) / parTime));

    const basePoints = cfg.scoring?.basePoints ?? 1000;
    const waterBonus = Math.round(waterEfficiency * 700);
    const energyBonus = Math.round(energyRatio * 450);
    const timeBonus = Math.round(timeBonusRatio * 350);
    const pruningBonus = Math.round(pruningUnusedRatio * 200);
    const overflowPenalty = state.overflowCount * 75;

    const totalScore = Math.max(
      100,
      basePoints + waterBonus + energyBonus + timeBonus + pruningBonus - overflowPenalty
    );

    const thresholds = cfg.scoring?.starThresholds ?? [1000, 1750, 2250];
    let stars = 1;
    if (totalScore >= thresholds[2]) {
      stars = 3;
    } else if (totalScore >= thresholds[1]) {
      stars = 2;
    }

    return {
      levelId: cfg.id,
      totalScore,
      stars,
      waterEfficiencyPct: Math.round(waterEfficiency * 100),
      energyRemainingPct: Math.round(energyRatio * 100),
      timeTakenSec: Math.round(state.elapsedTime * 10) / 10,
      waterLost: state.waterLost,
      overflowCount: state.overflowCount,
      prunesUsed: state.prunesUsed,
      breakdown: {
        basePoints,
        waterBonus,
        energyBonus,
        timeBonus,
        pruningBonus,
        overflowPenalty
      }
    };
  }
}
