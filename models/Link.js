import mongoose from "mongoose";

const linkSchema = new mongoose.Schema(
  {
    url: { 
      type: String, 
      required: true 
    },
    shorturl: { 
      type: String, 
      required: true, 
      unique: true, 
      index: true,
      lowercase: true,
      trim: true
    },
    customAlias: { 
      type: String, 
      unique: true, 
      sparse: true, 
      index: true,
      lowercase: true,
      trim: true
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    password: {
      type: String,
      default: null
    },
    isProtected: {
      type: Boolean,
      default: false
    },
    tags: {
      type: [String],
      default: [],
      index: true
    }
  },
  { 
    timestamps: true 
  }
);

// Map to the existing 'users' collection to maintain backward compatibility with old links
const Link = mongoose.models.Link || mongoose.model("Link", linkSchema, "users");

export default Link;
