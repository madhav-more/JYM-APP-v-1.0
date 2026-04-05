import WorkoutPlan from '../models/WorkoutPlan.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Get library of workout plans
export const getWorkoutPlans = asyncHandler(async (req, res) => {
  const { goal, difficulty } = req.query;
  const query = { isPublic: true };
  if (goal) query.goal = goal;
  if (difficulty) query.difficulty = difficulty;

  const plans = await WorkoutPlan.find(query);
  res.json(new ApiResponse(200, plans, 'Workout plans fetched successfully'));
});

// Generate AI Workout Plan
export const generateAIPlan = asyncHandler(async (req, res) => {
  const { goal, difficulty, daysPerWeek, focusAreas } = req.body;
  const user = req.user;

  const prompt = `Create a ${daysPerWeek}-day workout plan for a user whose goal is ${goal} and experience level is ${difficulty}. 
  Focus areas: ${focusAreas?.join(', ') || 'Full Body'}. 
  User stats: Age ${user.fitnessProfile.age}, Weight ${user.fitnessProfile.weight}kg.
  Output in JSON format with this structure: { "title": "...", "description": "...", "plan": [ { "dayName": "...", "exercises": [ { "exerciseId": "...", "name": "...", "sets": 3, "reps": "10-12", "restTime": 60 } ] } ] }.
  Please suggest real exercise names. I will map them to IDs later.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: "You are an expert AI Personal Trainer. Provide structured workout plans in JSON." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const aiPlan = JSON.parse(completion.choices[0].message.content);

    // Create the plan in DB
    const workoutPlan = await WorkoutPlan.create({
      ...aiPlan,
      creator: user._id,
      goal,
      difficulty,
      daysPerWeek,
      isAIGenerated: true,
      isPublic: false, // User's private plan
    });

    res.status(201).json(new ApiResponse(201, workoutPlan, 'AI Workout Plan generated successfully'));
  } catch (error) {
    console.error('AI Generation Error:', error);
    throw new ApiError(500, 'Failed to generate AI plan. Please check OpenAI API key.');
  }
});

// Create manual plan
export const createPlan = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.create({
    ...req.body,
    creator: req.user._id,
  });
  res.status(201).json(new ApiResponse(201, plan, 'Workout plan created successfully'));
});

// Get plan details
export const getPlanById = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.findById(req.params.id).populate('plan.exercises.exerciseId');
  if (!plan) throw new ApiError(404, 'Workout plan not found');
  res.json(new ApiResponse(200, plan, 'Workout plan fetched successfully'));
});
