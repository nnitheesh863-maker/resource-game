import { LevelValidator } from './LevelValidator.js';
import { level01 } from './level01.js';
import { level02 } from './level02.js';
import { level03 } from './level03.js';
import { level04 } from './level04.js';
import { level05 } from './level05.js';

const LEVELS = [level01, level02, level03, level04, level05];

/**
 * Registry and progression lookup for all game levels.
 */
export class LevelManager {
  constructor(levels = LEVELS) {
    this.levels = levels.map((lvl) => {
      const validation = LevelValidator.validate(lvl);
      if (!validation.valid) {
        throw new Error(`Invalid level ${lvl?.id}: ${validation.errors.join('; ')}`);
      }
      return lvl;
    });
  }

  getAll() {
    return this.levels;
  }

  getById(levelId) {
    return this.levels.find((l) => l.id === levelId) || null;
  }

  getNextLevelId(currentLevelId) {
    const idx = this.levels.findIndex((l) => l.id === currentLevelId);
    if (idx === -1 || idx + 1 >= this.levels.length) return null;
    return this.levels[idx + 1].id;
  }

  isUnlocked(levelId, progress) {
    if (levelId === 'level-01') return true;
    const unlocked = progress?.unlockedLevels || [];
    return unlocked.includes(levelId);
  }
}
