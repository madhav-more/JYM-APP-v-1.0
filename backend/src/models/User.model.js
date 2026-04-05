import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    profileImage: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["user", "trainer", "admin"],
      default: "user",
    },
    fitnessProfile: {
      age: { type: Number, default: 0 },
      weight: { type: Number, default: 0 }, // in kg
      height: { type: Number, default: 0 }, // in cm
      gender: { type: String, enum: ["Male", "Female", "Other", ""], default: "" },
      goal: { 
        type: String, 
        enum: ["Fat Loss", "Muscle Gain", "Endurance", "Flexibility", ""], 
        default: "" 
      },
      experienceLevel: { 
        type: String, 
        enum: ["Beginner", "Intermediate", "Advanced", ""], 
        default: "" 
      },
      healthConditions: [{ type: String }],
    },
    gamification: {
      level: { type: Number, default: 1 },
      totalXP: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 0 },
      lastWorkoutDate: { type: Date },
      badges: [{
        name: String,
        description: String,
        earnedAt: { type: Date, default: Date.now },
      }],
    },
    settings: {
      darkMode: { type: Boolean, default: true },
      notificationsEnabled: { type: Boolean, default: true },
    },
    subscription: {
        status: { type: String, enum: ["free", "premium"], default: "free" },
        endDate: { type: Date },
    }
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
