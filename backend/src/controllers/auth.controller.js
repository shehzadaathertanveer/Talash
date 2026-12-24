import { User } from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

// POST /api/auth/register
export const register = async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email and password are required' });
  }
  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Name must be at least 2 characters' });
  }
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists' });
  }

  const user = await User.create({ name: name.trim(), email: normalizedEmail, password });

  res.status(201).json({
    success: true,
    data: { user: publicUser(user), token: generateToken(user._id) },
  });
};

// POST /api/auth/login
export const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  const isValid = user ? await user.comparePassword(String(password)) : false;

  if (!user || !isValid) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  res.json({
    success: true,
    data: { user: publicUser(user), token: generateToken(user._id) },
  });
};

// GET /api/auth/me (protected)
export const getMe = async (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
};
