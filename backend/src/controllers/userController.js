import User, { USER_ROLES } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/asyncHandler.js';

export const getAllUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!role || !USER_ROLES.includes(role)) {
    throw new AppError(`Invalid role. Allowed roles: ${USER_ROLES.join(', ')}`, 400);
  }

  if (req.params.id === req.user._id.toString() && role !== 'admin') {
    throw new AppError('You cannot demote your own admin account.', 400);
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  res.status(200).json({
    success: true,
    user,
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    throw new AppError('You cannot delete your own account.', 400);
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
  });
});
