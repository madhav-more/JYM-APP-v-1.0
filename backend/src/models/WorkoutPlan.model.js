import mongoose from "mongoose";

const dayWorkoutSchema = new mongoose.Schema({
  dayName: { type: String, required: true }, // e.g., "Day 1", "Chest & Triceps"
  exercises: [{
    exerciseId: { type: mongoose.Schema.Types.ObjectId, ref: "Exercise", required: true },
    sets: { type: Number, required: true },
    reps: { type: String, required: true }, // e.g., "10-12" or "8"
    restTime: { type: Number, default: 60 }, // in seconds
  }]
});

const workoutPlanSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Admin, Trainer or User
    goal: { 
      type: String, 
      enum: ["Fat Loss", "Muscle Gain", "Endurance", "Flexibility", "Strength"],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    daysPerWeek: { type: Number, required: true },
    isAIGenerated: { type: Boolean, default: false },
    plan: [dayWorkoutSchema],
    isPublic: { type: Boolean, default: true },
    thumbnail: { type: String, default: "" },
  },
  { timestamps: true }
);

const WorkoutPlan = mongoose.model("WorkoutPlan", workoutPlanSchema);

export default WorkoutPlan;
