import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";

const SALT_ROUNDS = 10;

export interface JwtPayload {
  userId: string;
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(
  payload: JwtPayload,
  secret: string,
  expiresIn: SignOptions["expiresIn"] = "7d"
): string {
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyToken(token: string, secret: string): JwtPayload | null {
  try {
    return jwt.verify(token, secret) as JwtPayload;
  } catch {
    return null;
  }
}
