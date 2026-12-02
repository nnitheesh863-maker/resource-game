import mongoose from 'mongoose';

const gameSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    playerId: { type: String, required: true },
    levelId: { type: String, required: true },
    startTime: { type: Date, default: Date.now },
    completionTime: { type: Date, default: null },
    timeTakenSec: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    stars: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'completed', 'failed'], default: 'active' },
    reason: { type: String, default: null }
  },
  { timestamps: true }
);

gameSessionSchema.index({ playerId: 1, startTime: -1 });

export const GameSessionModel =
  mongoose.models.GameSession || mongoose.model('GameSession', gameSessionSchema);
