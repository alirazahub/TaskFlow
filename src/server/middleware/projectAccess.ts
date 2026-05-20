import { Response, NextFunction } from "express";
import { prisma } from "@/lib/prisma";
import type { AuthRequest } from "./auth";

export async function projectAccessMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const rawId = req.params.projectId || req.params.id;
  const projectId = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!projectId || !req.userId) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const member = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: { projectId, userId: req.userId },
    },
  });

  if (!member) {
    return res.status(403).json({ error: "Access denied" });
  }

  next();
}
