import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true },
    achievementId: { type: String, required: true },
    unlockedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

achievementSchema.index({ playerId: 1, achievementId: 1 }, { unique: true });

export const AchievementModel =
  mongoose.models.Achievement || mongoose.model('Achievement', achievementSchema);
