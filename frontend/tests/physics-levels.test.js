import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { LevelManager } from '../src/levels/LevelManager.js';
import { LevelValidator } from '../src/levels/LevelValidator.js';
import { reflectVelocity } from '../src/physics/Reflection.js';

const levelManager = new LevelManager();

test('Reflection vector math obeys v\' = v - 2(v·n)n with restitution', () => {
  const r = reflectVelocity(100, -100, 0, 1, 1.0, 0);
  assert.equal(r.bounced, true);
  assert.ok(Math.abs(r.vx - 100) < 1e-6);
  assert.ok(Math.abs(r.vy - 100) < 1e-6);

  const rDamped = reflectVelocity(0, -100, 0, 1, 0.8, 0);
  assert.ok(Math.abs(rDamped.vy - 80) < 1e-6);
});

test('LevelValidator accepts all 5 configured levels', () => {
  const levels = levelManager.getAll();
  assert.equal(levels.length, 5);
  for (const lvl of levels) {
    const res = LevelValidator.validate(lvl);
    assert.equal(res.valid, true, `Level ${lvl.id} invalid: ${res.errors.join(', ')}`);
  }
});

test('Special Rule: Cistern rejects water parcels that have not rebounded off a bumper', () => {
  const engine = new GameEngine();
  const lvl1 = levelManager.getById('level-01');
  engine.loadLevel(lvl1);

  const cistern = engine.state.cisterns[0];
  const directParcel = engine.state.spawnParcel(cistern.x, cistern.y - cistern.height * 0.5 + 2, 0, 120, {
    reboundCount: 0
  });
  const outcome = cistern.tryCollect(directParcel);
  assert.equal(outcome, 'REJECTED_DIRECT');
  assert.equal(cistern.currentWater, 0);

  const reboundedParcel = engine.state.spawnParcel(cistern.x, cistern.y - cistern.height * 0.5 + 2, 0, 120, {
    reboundCount: 1
  });
  const okOutcome = cistern.tryCollect(reboundedParcel);
  assert.equal(okOutcome, 'COLLECTED');
  assert.equal(cistern.currentWater, 1);
});

test('Level 01 (The First Drop) completes deterministically with intended solution', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-01'));

  const p1 = engine.state.pumps[0];
  const b1 = engine.state.bumpers[0];
  p1.setAngle(-64);
  b1.setAngle(-12);
  p1.setActive(true);

  for (let i = 0; i < 60 * 35; i++) {
    engine.stepFixed(1 / 60);
    if (engine.state.status !== 'PLAYING') break;
  }

  assert.equal(
    engine.state.status,
    'WON',
    `Level 01 ended with status=${engine.state.status} reason=${engine.state.failReason} cistern=${engine.state.cisterns[0].currentWater}/${engine.state.cisterns[0].requiredWater} lost=${engine.state.waterLost}`
  );
  assert.ok(engine.state.lastResult.stars >= 2);
});

test('Level 02 (Twin Terraces) completes sequentially across both cisterns', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-02'));

  const p1 = engine.state.pumps.find((p) => p.id === 'pump-1');
  const p2 = engine.state.pumps.find((p) => p.id === 'pump-2');
  const b1 = engine.state.bumpers.find((b) => b.id === 'bumper-1');
  const b2 = engine.state.bumpers.find((b) => b.id === 'bumper-2');
  const c1 = engine.state.cisterns.find((c) => c.id === 'cistern-1');
  const res2 = engine.state.reservoirs.find((r) => r.id === 'res-2');

  p1.setAngle(-64);
  b1.setAngle(-12);
  p1.setActive(true);

  let phase = 1;
  for (let i = 0; i < 60 * 60; i++) {
    engine.stepFixed(1 / 60);
    if (phase === 1 && c1.completed) {
      b1.setAngle(14);
      phase = 2;
    } else if (phase === 2 && res2.currentWater >= 10) {
      p1.setActive(false);
      p2.setAngle(-110);
      b2.setAngle(14);
      p2.setActive(true);
      phase = 3;
    }
    if (engine.state.status !== 'PLAYING') break;
  }

  assert.equal(
    engine.state.status,
    'WON',
    `Level 02 status=${engine.state.status} reason=${engine.state.failReason} c1=${c1.currentWater} c2=${engine.state.cisterns[1].currentWater} res2=${res2.currentWater} energy=${engine.state.energy.toFixed(1)}`
  );
});

test('Level 03 (The Branch Maze) completes when obstructing knots are pruned and 3 bumpers aligned', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-03'));

  engine.pruneBranch('branch-knot-1');
  engine.pruneBranch('branch-grow-1');

  const p1 = engine.state.pumps[0];
  const b1 = engine.state.bumpers[0];
  const b2 = engine.state.bumpers[1];
  const b3 = engine.state.bumpers[2];

  p1.setAngle(-64);
  b1.setAngle(-24);
  b2.setAngle(-60);
  b3.setAngle(5);
  p1.setActive(true);

  for (let i = 0; i < 60 * 50; i++) {
    engine.stepFixed(1 / 60);
    if (engine.state.status !== 'PLAYING') break;
  }

  assert.equal(
    engine.state.status,
    'WON',
    `Level 03 status=${engine.state.status} reason=${engine.state.failReason} c1=${engine.state.cisterns[0].currentWater}/${engine.state.cisterns[0].requiredWater} lost=${engine.state.waterLost}`
  );
});

test('Level 04 (The Golden Circuit) completes within energy and overflow bounds', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-04'));

  engine.pruneBranch('branch-1');
  const p1 = engine.state.pumps.find((p) => p.id === 'pump-1');
  const p2 = engine.state.pumps.find((p) => p.id === 'pump-2');
  const b1 = engine.state.bumpers.find((b) => b.id === 'bumper-1');
  const b2 = engine.state.bumpers.find((b) => b.id === 'bumper-2');
  const c1 = engine.state.cisterns.find((c) => c.id === 'cistern-1');
  const c2 = engine.state.cisterns.find((c) => c.id === 'cistern-2');
  const res2 = engine.state.reservoirs.find((r) => r.id === 'res-2');

  p1.setAngle(-64);
  b1.setAngle(-12);
  p1.setActive(true);

  let phase = 1;
  for (let i = 0; i < 60 * 70; i++) {
    engine.stepFixed(1 / 60);
    if (phase === 1 && c1.completed) {
      b1.setAngle(14);
      phase = 2;
    } else if (phase === 2 && res2.currentWater >= 11) {
      p1.setActive(false);
      p2.setAngle(-110);
      b2.setAngle(14);
      p2.setActive(true);
      phase = 3;
    }
    if (c2.completed) {
      p2.setActive(false);
    }
    if (engine.state.status !== 'PLAYING') break;
  }

  assert.equal(
    engine.state.status,
    'WON',
    `Level 04 status=${engine.state.status} reason=${engine.state.failReason} c1=${c1.currentWater} c2=${c2.currentWater} res2=${res2.currentWater} energy=${engine.state.energy.toFixed(1)} overflow=${engine.state.overflowCount}`
  );
});

test('Level 05 (The Master Bonsai) completes across 3 pumps, rotating limb, and 3 cisterns', () => {
  const engine = new GameEngine();
  engine.loadLevel(levelManager.getById('level-05'));

  engine.pruneBranch('branch-knot-1');
  engine.pruneBranch('branch-grow-1');

  const p1 = engine.state.pumps.find((p) => p.id === 'pump-1');
  const p2 = engine.state.pumps.find((p) => p.id === 'pump-2');
  const p3 = engine.state.pumps.find((p) => p.id === 'pump-3');
  const b1 = engine.state.bumpers.find((b) => b.id === 'bumper-1');
  const b2 = engine.state.bumpers.find((b) => b.id === 'bumper-2');
  const b3 = engine.state.bumpers.find((b) => b.id === 'bumper-3');
  const c1 = engine.state.cisterns.find((c) => c.id === 'cistern-1');
  const c2 = engine.state.cisterns.find((c) => c.id === 'cistern-2');
  const c3 = engine.state.cisterns.find((c) => c.id === 'cistern-3');
  const res2 = engine.state.reservoirs.find((r) => r.id === 'res-2');

  p1.setAngle(-64);
  b1.setAngle(-12);
  p1.setActive(true);

  let phase = 1;
  for (let i = 0; i < 60 * 120; i++) {
    engine.stepFixed(1 / 60);
    if (phase === 1 && c1.completed) {
      b1.setAngle(14);
      phase = 2;
    } else if (phase === 2 && res2.currentWater >= 20) {
      p1.setActive(false);
      p2.setAngle(-110);
      b2.setAngle(14);
      p2.setActive(true);
      phase = 3;
    } else if (phase === 3 && c2.currentWater >= 6) {
      p2.setActive(false);
      p3.setAngle(-70);
      b3.setAngle(-17);
      p3.setActive(true);
      phase = 4;
    }
    if (engine.state.status !== 'PLAYING') break;
  }

  assert.equal(
    engine.state.status,
    'WON',
    `Level 05 status=${engine.state.status} reason=${engine.state.failReason} c1=${c1.currentWater} c2=${c2.currentWater} c3=${c3.currentWater} res2=${res2.currentWater} energy=${engine.state.energy.toFixed(1)} overflow=${engine.state.overflowCount}`
  );
});
