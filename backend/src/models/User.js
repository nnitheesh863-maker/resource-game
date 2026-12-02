import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    passwordHash: { type: String, select: false }
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
