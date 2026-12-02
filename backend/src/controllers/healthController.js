import { getDatabaseMode } from '../config/db.js';

export function getHealth(req, res) {
  res.json({
    ok: true,
    service: 'bonsai-archimedes-api',
    gameId: 'G1707',
    databaseMode: getDatabaseMode(),
    timestamp: new Date().toISOString()
  });
}
