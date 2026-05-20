import type {
  AuthResponse,
  ProjectWithDetails,
  Task,
  User,
  SocketEvent,
} from "@/lib/types";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  signup: (email: string, name: string, password: string) =>
    request<AuthResponse>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, name, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ user: User }>("/api/auth/me"),

  getProjects: () =>
    request<{
      projects: Array<ProjectWithDetails & { role: string; memberCount: number }>;
    }>("/api/projects"),

  getProject: (id: string) =>
    request<{ project: ProjectWithDetails }>(`/api/projects/${id}`),

  createProject: (name: string, description?: string) =>
    request<{ project: ProjectWithDetails }>("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    }),

  addMember: (projectId: string, email: string) =>
    request<{ member: ProjectWithDetails["members"][0] }>(
      `/api/projects/${projectId}/members`,
      { method: "POST", body: JSON.stringify({ email }) }
    ),

  createTask: (
    projectId: string,
    data: { columnId: string; title: string; description?: string; assigneeId?: string }
  ) =>
    request<{ task: Task }>(`/api/projects/${projectId}/tasks`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateTask: (
    projectId: string,
    taskId: string,
    data: { title?: string; description?: string; assigneeId?: string | null }
  ) =>
    request<{ task: Task }>(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  moveTask: (
    projectId: string,
    taskId: string,
    data: { columnId: string; order: number }
  ) =>
    request<{ task: Task }>(`/api/projects/${projectId}/tasks/${taskId}/move`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteTask: (projectId: string, taskId: string) =>
    request<{ success: boolean }>(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: "DELETE",
    }),
};

export type { SocketEvent };
