import mongoose from "mongoose";

const logSetSchema = new mongoose.Schema({
  reps: { type: Number, required: true },
  weight: { type: Number, required: true }, // in kg
  completed: { type: Boolean, default: false },
});

const logExerciseSchema = new mongoose.Schema({
  exerciseId: { type: mongoose.Schema.Types.ObjectId, ref: "Exercise", required: true },
  name: { type: String, required: true }, // For quick display
  sets: [logSetSchema],
  restTime: { type: Number, default: 60 }, // in seconds
});

const workoutLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workoutPlanId: { type: mongoose.Schema.Types.ObjectId, ref: "WorkoutPlan" },
    workoutTitle: { type: String, required: true },
    date: { type: Date, default: Date.now },
    duration: { type: Number, default: 0 }, // in minutes
    caloriesBurned: { type: Number, default: 0 },
    logs: [logExerciseSchema],
    isCompleted: { type: Boolean, default: false },
    notes: { type: String },
    xpGained: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const WorkoutLog = mongoose.model("WorkoutLog", workoutLogSchema);

export default WorkoutLog;
