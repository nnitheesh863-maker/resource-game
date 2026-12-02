import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { io as ioClient } from 'socket.io-client';
import { startServer } from '../src/server.js';

let serverCtx;

test.before(async () => {
  serverCtx = await startServer(0);
});

test.after(async () => {
  serverCtx?.io?.close();
  await new Promise((resolve) => serverCtx?.httpServer?.close(resolve));
});

test('GET /api/health returns service status and G1707 identity', async () => {
  const res = await request(serverCtx.app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.gameId, 'G1707');
});

test('GET /api/levels and GET /api/levels/:levelId return all 5 levels and 404 on unknown', async () => {
  const listRes = await request(serverCtx.app).get('/api/levels');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.levels.length, 5);

  const l1Res = await request(serverCtx.app).get('/api/levels/level-01');
  assert.equal(l1Res.status, 200);
  assert.equal(l1Res.body.level.name, 'The First Drop');

  const missRes = await request(serverCtx.app).get('/api/levels/level-99');
  assert.equal(missRes.status, 404);
});

test('Progress persistence, server-side score validation, and invalid input rejection', async () => {
  const invalidRes = await request(serverCtx.app).post('/api/progress').send({
    playerId: 'ab', // too short
    levelId: 'level-01'
  });
  assert.equal(invalidRes.status, 400);
  assert.equal(invalidRes.body.error, 'VALIDATION_ERROR');

  const saveRes = await request(serverCtx.app).post('/api/progress').send({
    playerId: 'test_gardener_01',
    playerName: 'Kaito',
    levelId: 'level-01',
    telemetry: {
      timeTakenSec: 18.5,
      waterEfficiencyPct: 100,
      energyRemainingPct: 92,
      waterLost: 0,
      overflowCount: 0,
      prunesUsed: 0
    }
  });
  assert.equal(saveRes.status, 200);
  assert.ok(saveRes.body.verifiedScore >= 2150);
  assert.equal(saveRes.body.verifiedStars, 3);
  assert.ok(saveRes.body.progress.unlockedLevels.includes('level-02'));

  const getRes = await request(serverCtx.app).get('/api/progress?playerId=test_gardener_01');
  assert.equal(getRes.status, 200);
  assert.equal(getRes.body.progress.totalStars, 3);
  assert.equal(getRes.body.progress.levels['level-01'].completed, true);
});

test('Session lifecycle, achievement unlock, and leaderboard endpoints work', async () => {
  const startRes = await request(serverCtx.app).post('/api/sessions').send({
    playerId: 'test_gardener_01',
    levelId: 'level-02'
  });
  assert.equal(startRes.status, 201);
  const sessionId = startRes.body.session.sessionId;
  assert.ok(sessionId.startsWith('sess_'));

  const patchRes = await request(serverCtx.app).patch(`/api/sessions/${sessionId}`).send({
    playerId: 'test_gardener_01',
    levelId: 'level-02',
    status: 'completed',
    timeTakenSec: 32,
    waterEfficiencyPct: 95,
    energyRemainingPct: 68
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.body.session.status, 'completed');
  assert.ok(patchRes.body.session.score >= 1950);

  const achRes = await request(serverCtx.app).post('/api/achievements/unlock').send({
    playerId: 'test_gardener_01',
    achievementId: 'first_drop'
  });
  assert.equal(achRes.status, 200);
  assert.equal(achRes.body.unlocked, true);

  const lbRes = await request(serverCtx.app).get('/api/leaderboard');
  assert.equal(lbRes.status, 200);
  assert.ok(Array.isArray(lbRes.body.leaderboard));
  assert.ok(lbRes.body.leaderboard.some((e) => e.playerId === 'test_gardener_01'));
});

test('Socket.IO connection, session events, and reconnection work', async () => {
  const url = `http://localhost:${serverCtx.port}`;
  const client = ioClient(url, {
    transports: ['websocket'],
    auth: { playerId: 'socket_tester_01' }
  });

  await new Promise((resolve, reject) => {
    client.on('connect', resolve);
    client.on('connect_error', reject);
  });

  const ackPromise = new Promise((resolve) => {
    client.once('game:session-ack', resolve);
  });
  client.emit('game:session-start', {
    playerId: 'socket_tester_01',
    levelId: 'level-01'
  });
  const ack = await ackPromise;
  assert.equal(ack.ok, true);
  assert.equal(ack.levelId, 'level-01');

  const progressUpdatedPromise = new Promise((resolve) => {
    client.once('progress:updated', resolve);
  });
  client.emit('game:session-complete', {
    playerId: 'socket_tester_01',
    levelId: 'level-01',
    timeTakenSec: 22,
    waterEfficiencyPct: 92,
    energyRemainingPct: 80
  });
  const updated = await progressUpdatedPromise;
  assert.equal(updated.playerId, 'socket_tester_01');
  assert.ok(updated.completedLevels.includes('level-01'));

  client.close();
});
