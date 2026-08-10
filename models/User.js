import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    password: {
      type: String,
      required: true
    },
    name: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// Explicitly map this to 'user_accounts' since the 'users' collection is occupied by legacy links
const User = mongoose.models.User || mongoose.model("User", userSchema, "user_accounts");

export default User;
