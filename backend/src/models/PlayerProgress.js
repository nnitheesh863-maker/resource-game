import mongoose from 'mongoose';

const playerProgressSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true, unique: true, index: true },
    playerName: { type: String, default: 'Guest Gardener', maxlength: 40 },
    unlockedLevels: { type: [String], default: ['level-01'] },
    completedLevels: { type: [String], default: [] },
    totalScore: { type: Number, default: 0, index: -1 },
    totalStars: { type: Number, default: 0 },
    achievementIds: { type: [String], default: [] },
    lastPlayedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

playerProgressSchema.index({ totalScore: -1, totalStars: -1 });

export const PlayerProgressModel =
  mongoose.models.PlayerProgress || mongoose.model('PlayerProgress', playerProgressSchema);
