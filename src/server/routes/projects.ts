import { Router } from "express";
import { prisma } from "@/lib/prisma";
import { param } from "@/lib/params";
import { serializeUser, serializeTask } from "@/lib/serialize";
import { authMiddleware, AuthRequest } from "@/server/middleware/auth";
import { projectAccessMiddleware } from "@/server/middleware/projectAccess";
import type { Server as SocketServer } from "socket.io";

const DEFAULT_COLUMNS = ["To Do", "In Progress", "Done"];

export function createProjectRoutes(io: SocketServer) {
  const router = Router();
  router.use(authMiddleware);

  router.get("/", async (req: AuthRequest, res) => {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: req.userId! },
      include: {
        project: {
          include: {
            owner: true,
            members: { include: { user: true } },
            _count: { select: { columns: true } },
          },
        },
      },
      orderBy: { project: { updatedAt: "desc" } },
    });

    const projects = memberships.map((m) => ({
      id: m.project.id,
      name: m.project.name,
      description: m.project.description,
      ownerId: m.project.ownerId,
      createdAt: m.project.createdAt.toISOString(),
      updatedAt: m.project.updatedAt.toISOString(),
      role: m.role,
      memberCount: m.project.members.length,
    }));

    res.json({ projects });
  });

  router.post("/", async (req: AuthRequest, res) => {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: "Project name is required" });

    const project = await prisma.project.create({
      data: {
        name,
        description: description || null,
        ownerId: req.userId!,
        members: {
          create: { userId: req.userId!, role: "OWNER" },
        },
        columns: {
          create: DEFAULT_COLUMNS.map((colName, order) => ({ name: colName, order })),
        },
      },
      include: {
        members: { include: { user: true } },
        columns: { include: { tasks: { include: { assignee: true } } }, orderBy: { order: "asc" } },
      },
    });

    res.status(201).json({
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        ownerId: project.ownerId,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
        members: project.members.map((m) => ({
          id: m.id,
          projectId: m.projectId,
          userId: m.userId,
          role: m.role,
          user: serializeUser(m.user),
        })),
        columns: project.columns.map((c) => ({
          id: c.id,
          projectId: c.projectId,
          name: c.name,
          order: c.order,
          createdAt: c.createdAt.toISOString(),
          tasks: c.tasks.map(serializeTask),
        })),
      },
    });
  });

  router.get("/:id", projectAccessMiddleware, async (req: AuthRequest, res) => {
    const id = param(req.params.id);
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        members: { include: { user: true } },
        columns: {
          include: { tasks: { include: { assignee: true }, orderBy: { order: "asc" } } },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!project) return res.status(404).json({ error: "Project not found" });

    res.json({
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        ownerId: project.ownerId,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
        members: project.members.map((m) => ({
          id: m.id,
          projectId: m.projectId,
          userId: m.userId,
          role: m.role,
          user: serializeUser(m.user),
        })),
        columns: project.columns.map((c) => ({
          id: c.id,
          projectId: c.projectId,
          name: c.name,
          order: c.order,
          createdAt: c.createdAt.toISOString(),
          tasks: c.tasks.map(serializeTask),
        })),
      },
    });
  });

  router.post("/:id/members", projectAccessMiddleware, async (req: AuthRequest, res) => {
    const id = param(req.params.id);
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const existing = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: id, userId: user.id } },
    });
    if (existing) return res.status(409).json({ error: "User is already a member" });

    const member = await prisma.projectMember.create({
      data: { projectId: id, userId: user.id, role: "MEMBER" },
      include: { user: true },
    });

    const serialized = {
      id: member.id,
      projectId: member.projectId,
      userId: member.userId,
      role: member.role,
      user: serializeUser(member.user),
    };

    io.to(`project:${id}`).emit("project:event", {
      type: "member:added",
      projectId: id,
      member: serialized,
    });

    res.status(201).json({ member: serialized });
  });

  return router;
}
