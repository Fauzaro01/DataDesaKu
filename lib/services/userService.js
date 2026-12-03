const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../prisma');
const { NotFoundError, ValidationError } = require('../errors');

const SALT_ROUNDS = 12;

/**
 * Register a new user
 * @param {object} param0
 * @param {string} param0.nama - User name
 * @param {string} param0.email - User email
 * @param {string} param0.password - Plain text password
 * @returns {Promise<object>} Created user
 */
async function registerUser({ nama, email, password }) {
  const normalizedEmail = email.toLowerCase();

  // Check if email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new ValidationError('Email sudah terdaftar');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Create new user
  const newUser = await prisma.user.create({
    data: {
      nama,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'USER',
      desaId: 1,
    },
  });

  return newUser;
}

/**
 * Find user by email
 * @param {string} email
 * @returns {Promise<object|null>} User or null
 */
async function getUserByEmail(email) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
}

/**
 * Find user by ID with selected fields
 * @param {number} id
 * @returns {Promise<object|null>} User or null
 */
async function getUserById(id) {
  return prisma.user.findUnique({
    where: { id },
    include: {
      penduduk: true,
      pengajuanPenduduk: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });
}

/**
 * Update user profile (nama and email)
 * @param {number} userId
 * @param {object} param1
 * @param {string} param1.nama
 * @param {string} param1.email
 * @returns {Promise<object>} Updated user
 */
async function updateProfile(userId, { nama, email }) {
  const normalizedEmail = email.toLowerCase();

  // Check if email is taken by another user
  const existingUser = await prisma.user.findFirst({
    where: { email: normalizedEmail, NOT: { id: userId } },
  });

  if (existingUser) {
    throw new ValidationError('Email sudah digunakan oleh akun lain');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { nama, email: normalizedEmail },
  });

  return updatedUser;
}

/**
 * Change user password
 * @param {number} userId
 * @param {object} param1
 * @param {string} param1.currentPassword
 * @param {string} param1.newPassword
 * @returns {Promise<object>} Updated user
 */
async function changePassword(userId, { currentPassword, newPassword }) {
  // Get user with full password hash
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new NotFoundError('User tidak ditemukan');
  }

  // Verify current password
  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) {
    throw new ValidationError('Password saat ini tidak benar');
  }

  // Hash and update new password
  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  return updatedUser;
}

/**
 * Request a password reset token
 * @param {string} email
 * @returns {Promise<string|null>} Reset token, or null if user not found
 */
async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user) {
    return null;
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Save token to user
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken,
      resetTokenExpiry,
    },
  });

  return resetToken;
}

/**
 * Reset password using token
 * @param {string} token - Reset token
 * @param {string} newPassword - New plain text password
 * @returns {Promise<object>} Updated user
 */
async function resetPassword(token, newPassword) {
  // Verify token
  const user = await prisma.user.findFirst({
    where: {
      resetToken: token,
      resetTokenExpiry: { gte: new Date() },
    },
  });

  if (!user) {
    throw new ValidationError(
      'Token reset password tidak valid atau sudah kadaluarsa',
    );
  }

  // Update password and clear token
  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      resetToken: null,
      resetTokenExpiry: null,
    },
  });

  return updatedUser;
}

/**
 * Verify reset token is valid (for showing reset form)
 * @param {string} token
 * @returns {Promise<object|null>} User if token valid, null otherwise
 */
async function verifyResetToken(token) {
  return prisma.user.findFirst({
    where: {
      resetToken: token,
      resetTokenExpiry: { gte: new Date() },
    },
  });
}

/**
 * Update last login timestamp
 * @param {number} userId
 * @returns {Promise<object>} Updated user
 */
async function updateLastLogin(userId) {
  return prisma.user.update({
    where: { id: userId },
    data: { lastLogin: new Date() },
  });
}

module.exports = {
  registerUser,
  getUserByEmail,
  getUserById,
  updateProfile,
  changePassword,
  requestPasswordReset,
  resetPassword,
  verifyResetToken,
  updateLastLogin,
};
