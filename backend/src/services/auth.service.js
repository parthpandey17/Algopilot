import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/prisma.js';
import { config } from '../config/index.js';
import { AppError } from '../middlewares/errorHandler.js';
import { cacheDelete } from '../config/redis.js';

const googleClient = new OAuth2Client(config.google.clientId);

const generateToken = (userId) =>
  jwt.sign({ id: userId }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  role: user.role,
});

export const registerUser = async ({ name, email, password }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError('Email already registered', 409, 'CONFLICT');

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, password: hashed },
  });

  // Create empty coding profile
  await prisma.codingProfile.create({ data: { userId: user.id } });

  const token = generateToken(user.id);
  return { user: sanitizeUser(user), token };
};

export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.password) throw new AppError('Invalid credentials', 401, 'UNAUTHORIZED');

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new AppError('Invalid credentials', 401, 'UNAUTHORIZED');

  const token = generateToken(user.id);
  return { user: sanitizeUser(user), token };
};

export const googleAuth = async (idToken) => {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: config.google.clientId,
  });
  const payload = ticket.getPayload();
  if (!payload) throw new AppError('Invalid Google token', 401, 'UNAUTHORIZED');

  const { sub: googleId, email, name, picture: avatar } = payload;

  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId }, { email }] },
  });

  if (!user) {
    user = await prisma.user.create({
      data: { googleId, email, name, avatar },
    });
    await prisma.codingProfile.create({ data: { userId: user.id } });
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId, avatar: avatar || user.avatar },
    });
  }

  const token = generateToken(user.id);
  return { user: sanitizeUser(user), token };
};

export const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { codingProfile: true },
  });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  return user;
};
