// models/Goal.js
const mongoose = require("mongoose");

const GoalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    target: { type: Number, required: true, min: 0 },
    saved: { type: Number, required: true, min: 0, default: 0 },
    deadline: { type: Date, default: null },
    category: {
      type: String,
      enum: [
        "savings",
        "emergency",
        "major-purchase",
        "vacation",
        "retirement",
        "education",
        "other",
      ],
      default: "savings",
    },
    monthlyContribution: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

/**
 * Make sure the JSON returned includes `id` and not `_id`,
 * and removes __v.
 */
GoalSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

module.exports = mongoose.model("Goal", GoalSchema);
