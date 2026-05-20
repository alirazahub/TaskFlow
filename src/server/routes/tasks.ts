import { Router } from "express";
import { prisma } from "@/lib/prisma";
import { param } from "@/lib/params";
import { serializeTask } from "@/lib/serialize";
import { authMiddleware, AuthRequest } from "@/server/middleware/auth";
import { projectAccessMiddleware } from "@/server/middleware/projectAccess";
import type { Server as SocketServer } from "socket.io";

export function createTaskRoutes(io: SocketServer) {
  const router = Router({ mergeParams: true });
  router.use(authMiddleware);

  router.post(
    "/:projectId/tasks",
    projectAccessMiddleware,
    async (req: AuthRequest, res) => {
      const projectId = param(req.params.projectId);
      const { columnId, title, description, assigneeId } = req.body;
      if (!columnId || !title) {
        return res.status(400).json({ error: "Column ID and title are required" });
      }

      const column = await prisma.column.findFirst({
        where: { id: columnId, projectId },
      });
      if (!column) return res.status(404).json({ error: "Column not found" });

      const maxOrder = await prisma.task.aggregate({
        where: { columnId },
        _max: { order: true },
      });

      const task = await prisma.task.create({
        data: {
          columnId,
          title,
          description: description || null,
          assigneeId: assigneeId || null,
          order: (maxOrder._max.order ?? -1) + 1,
        },
        include: { assignee: true },
      });

      const serialized = serializeTask(task);
      io.to(`project:${projectId}`).emit("project:event", {
        type: "task:created",
        projectId,
        task: serialized,
        columnId,
      });

      res.status(201).json({ task: serialized });
    }
  );

  router.patch(
    "/:projectId/tasks/:taskId",
    projectAccessMiddleware,
    async (req: AuthRequest, res) => {
      const projectId = param(req.params.projectId);
      const taskId = param(req.params.taskId);
      const { title, description, assigneeId } = req.body;

      const existing = await prisma.task.findFirst({
        where: {
          id: taskId,
          column: { projectId },
        },
      });
      if (!existing) return res.status(404).json({ error: "Task not found" });

      const task = await prisma.task.update({
        where: { id: taskId },
        data: {
          ...(title !== undefined && { title }),
          ...(description !== undefined && { description }),
          ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
        },
        include: { assignee: true },
      });

      const serialized = serializeTask(task);
      io.to(`project:${projectId}`).emit("project:event", {
        type: "task:updated",
        projectId,
        task: serialized,
      });

      res.json({ task: serialized });
    }
  );

  router.patch(
    "/:projectId/tasks/:taskId/move",
    projectAccessMiddleware,
    async (req: AuthRequest, res) => {
      const projectId = param(req.params.projectId);
      const taskId = param(req.params.taskId);
      const { columnId, order } = req.body;
      if (!columnId || order === undefined) {
        return res.status(400).json({ error: "Column ID and order are required" });
      }

      const existing = await prisma.task.findFirst({
        where: {
          id: taskId,
          column: { projectId },
        },
      });
      if (!existing) return res.status(404).json({ error: "Task not found" });

      const fromColumnId = existing.columnId;

      const task = await prisma.task.update({
        where: { id: taskId },
        data: { columnId, order },
        include: { assignee: true },
      });

      const serialized = serializeTask(task);
      io.to(`project:${projectId}`).emit("project:event", {
        type: "task:moved",
        projectId,
        task: serialized,
        fromColumnId,
        toColumnId: columnId,
      });

      res.json({ task: serialized });
    }
  );

  router.delete(
    "/:projectId/tasks/:taskId",
    projectAccessMiddleware,
    async (req: AuthRequest, res) => {
      const projectId = param(req.params.projectId);
      const taskId = param(req.params.taskId);
      const existing = await prisma.task.findFirst({
        where: {
          id: taskId,
          column: { projectId },
        },
      });
      if (!existing) return res.status(404).json({ error: "Task not found" });

      await prisma.task.delete({ where: { id: taskId } });

      io.to(`project:${projectId}`).emit("project:event", {
        type: "task:deleted",
        projectId,
        taskId,
        columnId: existing.columnId,
      });

      res.json({ success: true });
    }
  );

  return router;
}
