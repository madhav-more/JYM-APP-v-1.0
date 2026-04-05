import express from 'express';
import multer from 'multer';
import {
  register,
  login,
  logout,
  refreshToken,
  getMe,
  changePassword,
  updateProfile,
  toggleSubscription,
  updateRole,
} from '../controllers/auth.controller.js';
import { verifyJWT } from '../middleware/auth.middleware.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.post('/logout', verifyJWT, logout);
router.get('/me', verifyJWT, getMe);
router.post('/change-password', verifyJWT, changePassword);
router.put('/profile', verifyJWT, upload.single('profileImage'), updateProfile);
router.post('/toggle-subscription', verifyJWT, toggleSubscription);
router.post('/update-role', verifyJWT, updateRole);


export default router;

