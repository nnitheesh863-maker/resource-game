import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { BRANCH_STATE } from '../src/entities/BranchObstacle.js';
import { LevelManager } from '../src/levels/LevelManager.js';
import { AchievementSystem } from '../src/systems/AchievementSystem.js';
import { SaveManager } from '../src/systems/SaveManager.js';

const levelManager = new LevelManager();

test('BranchObstacle deterministic growth FSM transitions DORMANT -> WARNING -> EXTENDING -> EXTENDED -> PRUNED', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-03'));

  const growBranch = engine.state.branches.find((b) => b.id === 'branch-grow-1');
  assert.equal(growBranch.state, BRANCH_STATE.DORMANT);

  // Advance to warning window (growStartTime = 8.5, warningDuration = 3.5 -> warns at 5.0s)
  for (let i = 0; i < 60 * 5.2; i++) engine.stepFixed(1 / 60);
  assert.equal(growBranch.state, BRANCH_STATE.WARNING);

  // Advance past growStartTime
  for (let i = 0; i < 60 * 3.6; i++) engine.stepFixed(1 / 60);
  assert.equal(growBranch.state, BRANCH_STATE.EXTENDING);

  // Advance to fully extended
  for (let i = 0; i < 60 * 4.5; i++) engine.stepFixed(1 / 60);
  assert.equal(growBranch.state, BRANCH_STATE.EXTENDED);
  assert.ok(growBranch.currentLength >= growBranch.targetLength);

  // Prune consumes 1 pruning charge and shrinks branch
  const chargesBefore = engine.state.pruningCharges;
  const pruned = engine.pruneBranch('branch-grow-1');
  assert.equal(pruned, true);
  assert.equal(growBranch.state, BRANCH_STATE.PRUNED);
  assert.equal(engine.state.pruningCharges, chargesBefore - 1);
});

test('Pause, resume, hint highlighting, and failure detection work properly', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-01'));

  engine.pause();
  assert.equal(engine.state.status, 'PAUSED');
  const tBefore = engine.state.elapsedTime;
  engine.stepFixed(1 / 60);
  assert.equal(engine.state.elapsedTime, tBefore);

  engine.resume();
  assert.equal(engine.state.status, 'PLAYING');

  const hint = engine.requestHint();
  assert.ok(hint.text.length > 10);
  assert.ok(hint.targetId);

  // Verify failure triggers if water drops off-screen continuously
  const p1 = engine.state.pumps[0];
  p1.setAngle(-110); // aim left off the lower terrace
  p1.setActive(true);
  for (let i = 0; i < 60 * 30; i++) {
    engine.stepFixed(1 / 60);
    if (engine.state.status !== 'PLAYING') break;
  }
  assert.equal(engine.state.status, 'LOST');
  assert.ok(engine.state.failReason.includes('water'));
});

test('SaveManager and AchievementSystem unlock progression and achievements cleanly', () => {
  const save = new SaveManager();
  const ach = new AchievementSystem();

  const { progress, newlyUnlocked } = save.recordLevelWin(
    {
      levelId: 'level-01',
      totalScore: 2200,
      stars: 3,
      waterEfficiencyPct: 100,
      energyRemainingPct: 88,
      timeTakenSec: 18,
      waterLost: 0
    },
    'level-02',
    ach
  );

  assert.ok(progress.unlockedLevels.includes('level-02'));
  assert.ok(progress.completedLevels.includes('level-01'));
  assert.equal(progress.totalStars, 3);
  const ids = newlyUnlocked.map((a) => a.id);
  assert.ok(ids.includes('first_drop'));
  assert.ok(ids.includes('perfect_rebound'));
  assert.ok(ids.includes('water_saver'));
  assert.ok(ids.includes('efficient_engineer'));
});
