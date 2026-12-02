import { Router } from 'express';
import { unlockAchievement } from '../controllers/achievementController.js';
import { getHealth } from '../controllers/healthController.js';
import { getLeaderboard } from '../controllers/leaderboardController.js';
import { getLevel, listLevels } from '../controllers/levelController.js';
import { getProgress, saveProgress } from '../controllers/progressController.js';
import { startSession, updateSession } from '../controllers/sessionController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/health', getHealth);
router.get('/levels', listLevels);
router.get('/levels/:levelId', getLevel);

router.get('/progress', optionalAuth, getProgress);
router.post('/progress', optionalAuth, saveProgress);

router.post('/sessions', optionalAuth, startSession);
router.patch('/sessions/:sessionId', optionalAuth, updateSession);

router.post('/achievements/unlock', optionalAuth, unlockAchievement);
router.get('/leaderboard', getLeaderboard);

export default router;
