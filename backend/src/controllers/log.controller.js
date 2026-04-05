import WorkoutLog from '../models/WorkoutLog.model.js';
import User from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Create a new workout log
export const createLog = asyncHandler(async (req, res) => {
  const { workoutPlanId, workoutTitle, logs, duration, caloriesBurned } = req.body;
  const user = await User.findById(req.user._id);

  if (!workoutTitle || !logs) {
    throw new ApiError(400, 'Workout title and logs are required');
  }

  // Calculate XP (Example logic: 10 XP per exercise completed)
  const xpGained = logs.length * 10;
  
  const log = await WorkoutLog.create({
    userId: req.user._id,
    workoutPlanId,
    workoutTitle,
    logs,
    duration,
    caloriesBurned,
    xpGained,
    isCompleted: true,
  });

  // Update User Gamification
  user.gamification.totalXP += xpGained;
  
  // Streak logic (Simple: check if last workout was within 2 days)
  const now = new Date();
  if (user.gamification.lastWorkoutDate) {
    const diffTime = Math.abs(now - user.gamification.lastWorkoutDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      user.gamification.currentStreak += 1;
    } else if (diffDays > 1) {
      user.gamification.currentStreak = 1;
    }
  } else {
    user.gamification.currentStreak = 1;
  }
  
  user.gamification.lastWorkoutDate = now;
  
  // Level Up logic (Example: 100 XP per level)
  user.gamification.level = Math.floor(user.gamification.totalXP / 100) + 1;
  
  await user.save();

  res.status(201).json(new ApiResponse(201, { log, user: { level: user.gamification.level, currentStreak: user.gamification.currentStreak } }, 'Workout log saved successfully'));
});

// Get user's workout history
export const getLogHistory = asyncHandler(async (req, res) => {
  const logs = await WorkoutLog.find({ userId: req.user._id }).sort({ date: -1 });
  res.json(new ApiResponse(200, logs, 'Workout history fetched successfully'));
});

// Get stats for dashboard
export const getStats = asyncHandler(async (req, res) => {
  const logs = await WorkoutLog.find({ userId: req.user._id });
  
  const stats = {
    totalWorkouts: logs.length,
    totalDuration: logs.reduce((acc, log) => acc + log.duration, 0),
    totalCalories: logs.reduce((acc, log) => acc + log.caloriesBurned, 0),
    monthlyCounts: Array(12).fill(0), // Placeholder for monthly chart data
  };

  // Populate monthlyCounts (simplified)
  logs.forEach(log => {
      const month = new Date(log.date).getMonth();
      stats.monthlyCounts[month]++;
  });

  res.json(new ApiResponse(200, stats, 'User stats fetched successfully'));
});
