import User from '../models/User.model.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Get Global Leaderboard
export const getLeaderboard = asyncHandler(async (req, res) => {
  const topUsers = await User.find({})
    .sort({ 'gamification.totalXP': -1 })
    .limit(10)
    .select('name profileImage gamification.level gamification.totalXP');

  res.json(new ApiResponse(200, topUsers, 'Leaderboard fetched successfully'));
});

// Toggle Friend (Mock logic)
export const toggleFollow = asyncHandler(async (req, res) => {
  // Real implementation would use a Follows collection or array in User model
  res.json(new ApiResponse(200, null, 'Followed successfully'));
});
