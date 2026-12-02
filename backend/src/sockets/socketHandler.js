import { z } from 'zod';
import { progressStore } from '../services/progressStore.js';
import { levelIdSchema, playerIdSchema } from '../validators/schemas.js';

const sessionStartPayload = z.object({
  playerId: playerIdSchema,
  levelId: levelIdSchema,
  sessionId: z.string().nullable().optional()
});

const sessionCompletePayload = z.object({
  playerId: playerIdSchema,
  playerName: z.string().max(40).optional(),
  levelId: levelIdSchema,
  timeTakenSec: z.number().min(0).max(3600),
  waterEfficiencyPct: z.number().min(0).max(100),
  energyRemainingPct: z.number().min(0).max(100),
  waterLost: z.number().int().min(0).max(200).optional(),
  overflowCount: z.number().int().min(0).max(200).optional(),
  prunesUsed: z.number().int().min(0).max(20).optional()
});

/**
 * Attaches validated Socket.IO real-time event handlers for progress & leaderboard sync.
 */
export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    const authPlayerId = socket.handshake?.auth?.playerId;
    if (typeof authPlayerId === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(authPlayerId)) {
      socket.join(`player:${authPlayerId}`);
    }

    socket.on('player:connected', (raw) => {
      const parsed = z.object({ playerId: playerIdSchema }).safeParse(raw);
      if (!parsed.success) {
        socket.emit('socket:error', { message: 'Invalid playerId' });
        return;
      }
      socket.join(`player:${parsed.data.playerId}`);
      socket.emit('player:connected', { ok: true, playerId: parsed.data.playerId });
    });

    socket.on('game:session-start', (raw) => {
      const parsed = sessionStartPayload.safeParse(raw);
      if (!parsed.success) {
        socket.emit('socket:error', { message: 'Invalid session-start payload' });
        return;
      }
      socket.emit('game:session-ack', { ok: true, levelId: parsed.data.levelId });
    });

    socket.on('game:session-complete', async (raw) => {
      const parsed = sessionCompletePayload.safeParse(raw);
      if (!parsed.success) {
        socket.emit('socket:error', { message: 'Invalid session-complete payload' });
        return;
      }
      try {
        const res = await progressStore.saveLevelResult({
          playerId: parsed.data.playerId,
          playerName: parsed.data.playerName,
          levelId: parsed.data.levelId,
          telemetry: parsed.data
        });
        io.to(`player:${parsed.data.playerId}`).emit('progress:updated', res.progress);
        const top = await progressStore.getLeaderboard(10);
        io.emit('leaderboard:updated', top);
      } catch (err) {
        socket.emit('socket:error', { message: err.message });
      }
    });
  });
}
