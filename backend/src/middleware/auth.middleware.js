import { verifyAccessToken } from '../services/jwt.service.js';
import User from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.header('Authorization')?.replace('Bearer ', '');

  if (!token) throw new ApiError(401, 'Unauthorized: No token provided');

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw new ApiError(401, 'Unauthorized: Invalid or expired token');
  }

  const user = await User.findById(decoded._id).select('-password -refreshToken');
  if (!user) throw new ApiError(401, 'Unauthorized: User not found');

  req.user = user;
  next();
});
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'Forbidden: You do not have permission to perform this action');
    }
    next();
  };
};
