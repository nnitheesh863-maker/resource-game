import mongoose from 'mongoose';

const levelProgressSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true },
    levelId: { type: String, required: true },
    completed: { type: Boolean, default: false },
    bestScore: { type: Number, default: 0 },
    bestTimeSec: { type: Number, default: null },
    stars: { type: Number, default: 0, min: 0, max: 3 },
    attempts: { type: Number, default: 0 },
    waterEfficiencyPct: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// ESR-aligned unique compound index per player & level
levelProgressSchema.index({ playerId: 1, levelId: 1 }, { unique: true });

export const LevelProgressModel =
  mongoose.models.LevelProgress || mongoose.model('LevelProgress', levelProgressSchema);
