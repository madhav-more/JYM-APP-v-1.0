import Exercise from '../models/Exercise.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Get all exercises
export const getExercises = asyncHandler(async (req, res) => {
  const { muscleGroup, difficulty, search } = req.query;
  
  const query = {};
  if (muscleGroup) query.muscleGroups = muscleGroup;
  if (difficulty) query.difficulty = difficulty;
  if (search) query.name = { $regex: search, $options: 'i' };

  const exercises = await Exercise.find(query);
  res.json(new ApiResponse(200, exercises, 'Exercises fetched successfully'));
});

// Create exercise (Admin only)
export const createExercise = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Only admins can create exercises');
  }

  const exercise = await Exercise.create(req.body);
  res.status(201).json(new ApiResponse(201, exercise, 'Exercise created successfully'));
});

// Get exercise by ID
export const getExerciseById = asyncHandler(async (req, res) => {
  const exercise = await Exercise.findById(req.params.id);
  if (!exercise) throw new ApiError(404, 'Exercise not found');
  res.json(new ApiResponse(200, exercise, 'Exercise fetched successfully'));
});
