// src/Auth.js
import { SignJWT, jwtVerify } from 'jose';

export default class Auth {
   async GenerateToken(userId, env) {
    return await new SignJWT({ userId })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(new TextEncoder().encode(env.JWT_SECRET));
  }

  async VerifyToken(token, env) {
    try {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(env.JWT_SECRET)
      );
      return payload;
    } catch {
      return null;
    }
  }
}