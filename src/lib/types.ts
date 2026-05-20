export type Role = "OWNER" | "ADMIN" | "MEMBER";

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: Role;
  user: User;
}

export interface Column {
  id: string;
  projectId: string;
  name: string;
  order: number;
  createdAt: string;
}

export interface Task {
  id: string;
  columnId: string;
  title: string;
  description: string | null;
  order: number;
  assigneeId: string | null;
  assignee: User | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectWithDetails extends Project {
  members: ProjectMember[];
  columns: (Column & { tasks: Task[] })[];
}

export interface AuthResponse {
  user: User;
  token: string;
}

export type SocketEvent =
  | { type: "task:created"; projectId: string; task: Task; columnId: string }
  | { type: "task:updated"; projectId: string; task: Task }
  | { type: "task:moved"; projectId: string; task: Task; fromColumnId: string; toColumnId: string }
  | { type: "task:deleted"; projectId: string; taskId: string; columnId: string }
  | { type: "column:created"; projectId: string; column: Column }
  | { type: "member:added"; projectId: string; member: ProjectMember };
