import mongoose from "mongoose";

const exerciseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    muscleGroups: [{ 
      type: String, 
      enum: ["Chest", "Back", "Legs", "Shoulders", "Biceps", "Triceps", "Core", "Full Body"],
    }],
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    media: {
      url: { type: String, default: "" }, // Cloudinary URL
      type: { type: String, enum: ["image", "video"], default: "image" },
    },
    aiInstructions: {
      type: String, // Voice guidance/Cues
    },
    estimatedCaloriesPerMin: {
      type: Number,
      default: 5,
    },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

const Exercise = mongoose.model("Exercise", exerciseSchema);

export default Exercise;
