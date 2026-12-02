import mongoose from 'mongoose';

const leaderboardSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true, unique: true },
    playerName: { type: String, default: 'Guest Gardener' },
    totalScore: { type: Number, default: 0 },
    totalStars: { type: Number, default: 0 },
    completedCount: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

leaderboardSchema.index({ totalScore: -1, totalStars: -1, updatedAt: 1 });

export const LeaderboardModel =
  mongoose.models.Leaderboard || mongoose.model('Leaderboard', leaderboardSchema);
