const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('./model');
const config = require('../../shared/config');
const { ConflictError, UnauthorizedError, NotFoundError } = require('../../shared/errors');

const SALT_ROUNDS = 10;

const signToken = (user) => {
  return jwt.sign(
    {
      sub: user.id || user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

const registerUser = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    password: passwordHash,
    role: 'user',
  });

  const userJson = user.toJSON();
  const token = signToken(userJson);
  return { user: userJson, token };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const userJson = user.toJSON();
  const token = signToken(userJson);
  return { user: userJson, token };
};

const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User not found', 'USER_NOT_FOUND');
  }
  return user.toJSON();
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  signToken,
};
