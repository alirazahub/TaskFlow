import { Router } from "express";
import { hashPassword, verifyPassword, signToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeUser } from "@/lib/serialize";
import { authMiddleware, AuthRequest } from "@/server/middleware/auth";

const router = Router();

router.post("/signup", async (req, res) => {
  const { email, name, password } = req.body;

  if (!email || !name || !password) {
    return res.status(400).json({ error: "Email, name, and password are required" });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: "Email already registered" });
  }

  const hashed = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email, name, password: hashed },
  });

  const token = signToken(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET!
  );

  res.status(201).json({ user: serializeUser(user), token });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = signToken(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET!
  );

  res.json({ user: serializeUser(user), token });
});

router.get("/me", authMiddleware, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ user: serializeUser(user) });
});

export default router;
