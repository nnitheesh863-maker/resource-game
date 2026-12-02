import { z } from 'zod';

export const playerIdSchema = z
  .string()
  .min(3)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid playerId format');

export const levelIdSchema = z.enum([
  'level-01',
  'level-02',
  'level-03',
  'level-04',
  'level-05'
]);

export const telemetrySchema = z.object({
  timeTakenSec: z.number().min(1).max(3600),
  waterEfficiencyPct: z.number().min(0).max(100),
  energyRemainingPct: z.number().min(0).max(100),
  waterLost: z.number().int().min(0).max(200).default(0),
  overflowCount: z.number().int().min(0).max(200).default(0),
  prunesUsed: z.number().int().min(0).max(20).default(0)
});

export const saveProgressSchema = z.object({
  playerId: playerIdSchema,
  playerName: z.string().min(1).max(40).optional(),
  levelId: levelIdSchema,
  telemetry: telemetrySchema
});

export const createSessionSchema = z.object({
  playerId: playerIdSchema,
  levelId: levelIdSchema
});

export const updateSessionSchema = z.object({
  playerId: playerIdSchema.optional(),
  levelId: levelIdSchema.optional(),
  status: z.enum(['active', 'completed', 'failed']),
  reason: z.string().max(240).optional(),
  timeTakenSec: z.number().min(0).max(3600).optional(),
  waterEfficiencyPct: z.number().min(0).max(100).optional(),
  energyRemainingPct: z.number().min(0).max(100).optional(),
  waterLost: z.number().int().min(0).max(200).optional(),
  overflowCount: z.number().int().min(0).max(200).optional(),
  prunesUsed: z.number().int().min(0).max(20).optional()
});

export const unlockAchievementSchema = z.object({
  playerId: playerIdSchema,
  achievementId: z.enum([
    'first_drop',
    'perfect_rebound',
    'water_saver',
    'efficient_engineer',
    'master_gardener',
    'five_level_champion'
  ])
});
