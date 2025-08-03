// src/Users.js
import bcrypt from 'bcryptjs';

export default class Users {
  static async Register(env, { email, password }) {
    // Validate input
    if (!email || !password) throw new Error('Email and password required');
    if (password.length < 8) throw new Error('Password must be 8+ characters');

    // Check if user exists
    const existingUser = await env.USERS_DATA.get(`user:${email}`);
    if (existingUser) throw new Error('User already exists');

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    // Store user
    await env.USERS_DATA.put(`user:${email}`, JSON.stringify(user));
    return { email, createdAt: user.createdAt };
  }

  static async Login(env, { email, password }) {
    const userData = await env.USERS_DATA.get(`user:${email}`);
    if (!userData) throw new Error('User not found');

    const user = JSON.parse(userData);
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) throw new Error('Invalid credentials');

    return { email: user.email };
  }
}