import express from 'express';
import { getExercises, createExercise, getExerciseById } from '../controllers/exercise.controller.js';
import { getWorkoutPlans, generateAIPlan, createPlan, getPlanById } from '../controllers/plan.controller.js';
import { createLog, getLogHistory, getStats } from '../controllers/log.controller.js';
import { getLeaderboard } from '../controllers/social.controller.js';
import { verifyJWT } from '../middleware/auth.middleware.js';

const router = express.Router();

// Exercise Library
router.get('/exercises', verifyJWT, getExercises);
router.post('/exercises', verifyJWT, createExercise);
router.get('/exercises/:id', verifyJWT, getExerciseById);

// Workout Plans
router.get('/plans', verifyJWT, getWorkoutPlans);
router.post('/plans', verifyJWT, createPlan);
router.get('/plans/:id', verifyJWT, getPlanById);
router.post('/plans/ai-generate', verifyJWT, generateAIPlan);

// Workout Logs & Stats
router.post('/logs', verifyJWT, createLog);
router.get('/logs/history', verifyJWT, getLogHistory);
router.get('/logs/stats', verifyJWT, getStats);

// Social & Community
router.get('/social/leaderboard', verifyJWT, getLeaderboard);

export default router;
