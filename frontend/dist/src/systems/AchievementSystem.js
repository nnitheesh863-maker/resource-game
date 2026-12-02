import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Evaluates and unlocks achievements based on level completion results & player progress.
 */
export class AchievementSystem {
  evaluateUnlocked(result, progress) {
    const existing = new Set(progress.achievements || []);
    const newlyUnlocked = [];

    const check = (id, condition) => {
      if (condition && !existing.has(id)) {
        existing.add(id);
        const def = GAME_CONFIG.ACHIEVEMENTS.find((a) => a.id === id);
        if (def) newlyUnlocked.push(def);
      }
    };

    check('first_drop', result.levelId === 'level-01');
    check('perfect_rebound', result.waterEfficiencyPct >= 90);
    check('water_saver', result.waterLost === 0);
    check('efficient_engineer', result.energyRemainingPct >= 45);

    const threeStarCount = Object.values(progress.levels || {}).filter((l) => l.stars >= 3).length;
    check('master_gardener', threeStarCount >= 3);

    const completedCount = Object.values(progress.levels || {}).filter((l) => l.completed).length;
    check('five_level_champion', completedCount >= 5);

    return {
      allAchievements: Array.from(existing),
      newlyUnlocked
    };
  }
}
