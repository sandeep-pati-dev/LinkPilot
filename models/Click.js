import mongoose from "mongoose";

const clickSchema = new mongoose.Schema(
  {
    linkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Link",
      required: true,
      index: true
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    },
    userAgent: {
      type: String
    },
    deviceType: {
      type: String,
      required: true
    },
    browser: {
      type: String,
      required: true
    },
    os: {
      type: String,
      required: true
    },
    referrer: {
      type: String,
      default: ""
    },
    country: {
      type: String,
      default: "Unknown"
    },
    isBot: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: false
  }
);

const Click = mongoose.models.Click || mongoose.model("Click", clickSchema, "clicks");

export default Click;
