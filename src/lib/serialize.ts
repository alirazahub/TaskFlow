import type { User as PrismaUser, Task as PrismaTask } from "@prisma/client";

export function serializeUser(user: PrismaUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeTask(
  task: PrismaTask & { assignee?: PrismaUser | null }
) {
  return {
    id: task.id,
    columnId: task.columnId,
    title: task.title,
    description: task.description,
    order: task.order,
    assigneeId: task.assigneeId,
    assignee: task.assignee ? serializeUser(task.assignee) : null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
