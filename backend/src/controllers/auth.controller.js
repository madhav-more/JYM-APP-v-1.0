import User from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../services/jwt.service.js';
import { uploadToCloudinary, getPublicIdFromUrl, deleteFromCloudinary } from '../services/cloudinary.service.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
};

const generateTokensForUser = async (user) => {
  const payload = {
    _id: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({ _id: user._id });

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

// ─── REGISTER ─────────────────────────────────────────────────────────────────
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email and password are required');
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new ApiError(409, 'User with this email already exists');
  }

  const user = await User.create({
    name,
    email: email.toLowerCase().trim(),
    password,
    role: role || 'user',
  });

  const { accessToken, refreshToken } = await generateTokensForUser(user);

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage,
  };

  res
    .status(201)
    .cookie('accessToken', accessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 })
    .cookie('refreshToken', refreshToken, { ...COOKIE_OPTIONS, maxAge: 7 * 24 * 60 * 60 * 1000 })
    .json(new ApiResponse(201, { user: safeUser, accessToken, refreshToken }, 'User registered successfully'));
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) throw new ApiError(401, 'Invalid email or password');

  const isPasswordValid = await user.comparePassword(password.trim());
  if (!isPasswordValid) throw new ApiError(401, 'Invalid email or password');

  const { accessToken, refreshToken } = await generateTokensForUser(user);

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage,
    fitnessProfile: user.fitnessProfile,
    gamification: user.gamification,
  };

  res
    .status(200)
    .cookie('accessToken', accessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 })
    .cookie('refreshToken', refreshToken, { ...COOKIE_OPTIONS, maxAge: 7 * 24 * 60 * 60 * 1000 })
    .json(new ApiResponse(200, { user: safeUser, accessToken, refreshToken }, 'Login successful'));
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────
export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { refreshToken: null });

  res
    .clearCookie('accessToken', COOKIE_OPTIONS)
    .clearCookie('refreshToken', COOKIE_OPTIONS)
    .json(new ApiResponse(200, null, 'Logged out successfully'));
});

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────
export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;

  if (!token) throw new ApiError(401, 'Refresh token required');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded._id);
  if (!user || user.refreshToken !== token) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
    await generateTokensForUser(user);

  res
    .status(200)
    .cookie('accessToken', newAccessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 })
    .cookie('refreshToken', newRefreshToken, { ...COOKIE_OPTIONS, maxAge: 7 * 24 * 60 * 60 * 1000 })
    .json(new ApiResponse(200, { accessToken: newAccessToken }, 'Token refreshed'));
});

// ─── GET ME ───────────────────────────────────────────────────────────────────
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password -refreshToken');
  res.json(new ApiResponse(200, user, 'Profile fetched'));
});

// ─── UPDATE PROFILE (SELF) ────────────────────────────────────────────────────
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  const { name, fitnessProfile, settings } = req.body;

  if (name) user.name = name;
  if (fitnessProfile) user.fitnessProfile = { ...user.fitnessProfile, ...fitnessProfile };
  if (settings) user.settings = { ...user.settings, ...settings };

  // Handle Cloudinary Upload
  if (req.file) {
    if (user.profileImage) {
      const oldPublicId = getPublicIdFromUrl(user.profileImage);
      if (oldPublicId) {
        await deleteFromCloudinary(oldPublicId).catch((err) =>
          console.error('Failed to delete old profile image:', err)
        );
      }
    }
    const result = await uploadToCloudinary(req.file.buffer, { folder: 'jym_profiles' });
    user.profileImage = result.secure_url;
  }

  await user.save();

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage,
    fitnessProfile: user.fitnessProfile,
    gamification: user.gamification,
  };

  res.json(new ApiResponse(200, safeUser, 'Profile updated successfully'));
});

// ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Both current and new password are required');
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters');
  }

  const user = await User.findById(req.user._id);
  const isValid = await user.comparePassword(currentPassword);
  if (!isValid) throw new ApiError(400, 'Current password is incorrect');

  user.password = newPassword;
  await user.save();

  res.json(new ApiResponse(200, null, 'Password changed successfully'));
});

// ─── TOGGLE SUBSCRIPTION (SIMULATED) ──────────────────────────────────────────
export const toggleSubscription = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  user.subscription.status = user.subscription.status === 'premium' ? 'free' : 'premium';
  user.subscription.endDate = user.subscription.status === 'premium' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null;

  await user.save();
  res.json(new ApiResponse(200, user.subscription, `Subscription updated to ${user.subscription.status}`));
});

// ─── UPDATE ROLE (SIMULATED FOR TESTING) ──────────────────────────────────────
export const updateRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!role || !['user', 'trainer', 'admin'].includes(role)) {
    throw new ApiError(400, 'Invalid role provided');
  }

  const user = await User.findByIdAndUpdate(req.user._id, { role }, { new: true });
  res.json(new ApiResponse(200, { role: user.role }, `Role updated to ${user.role}`));
});


