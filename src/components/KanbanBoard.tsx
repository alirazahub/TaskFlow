"use client";

import { useState } from "react";
import type { ProjectWithDetails, Task, SocketEvent } from "@/lib/types";
import { Button, Card, Modal, Input, Avatar } from "@/components/ui";
import { api } from "@/lib/api";
import { useSocket } from "@/hooks/useSocket";
import { useAuth } from "@/context/AuthContext";

interface KanbanBoardProps {
  initialProject: ProjectWithDetails;
}

export function KanbanBoard({ initialProject }: KanbanBoardProps) {
  const { token } = useAuth();
  const [project, setProject] = useState(initialProject);
  const [addingToColumn, setAddingToColumn] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [error, setError] = useState("");

  useSocket(token, project.id, (event: SocketEvent) => {
    setProject((prev) => {
      const columns = prev.columns.map((c) => ({
        ...c,
        tasks: [...c.tasks],
      }));

      switch (event.type) {
        case "task:created": {
          const col = columns.find((c) => c.id === event.columnId);
          if (col && !col.tasks.find((t) => t.id === event.task.id)) {
            col.tasks.push(event.task);
          }
          break;
        }
        case "task:updated":
        case "task:moved": {
          columns.forEach((c) => {
            c.tasks = c.tasks.filter((t) => t.id !== event.task.id);
          });
          const target = columns.find((c) => c.id === event.task.columnId);
          if (target) {
            target.tasks.splice(event.task.order, 0, event.task);
            target.tasks.sort((a, b) => a.order - b.order);
          }
          break;
        }
        case "task:deleted": {
          const col = columns.find((c) => c.id === event.columnId);
          if (col) col.tasks = col.tasks.filter((t) => t.id !== event.taskId);
          break;
        }
        case "member:added": {
          if (!prev.members.find((m) => m.id === event.member.id)) {
            return { ...prev, members: [...prev.members, event.member] };
          }
          return prev;
        }
      }

      return { ...prev, columns };
    });
  });

  const handleAddTask = async (columnId: string) => {
    if (!newTaskTitle.trim()) return;
    try {
      await api.createTask(project.id, { columnId, title: newTaskTitle.trim() });
      setNewTaskTitle("");
      setAddingToColumn(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create task");
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    try {
      await api.addMember(project.id, inviteEmail.trim());
      setInviteEmail("");
      setShowInvite(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to invite member");
    }
  };

  const handleDragStart = (task: Task) => setDraggedTask(task);

  const handleDrop = async (columnId: string, order: number) => {
    if (!draggedTask || draggedTask.columnId === columnId && draggedTask.order === order) {
      setDraggedTask(null);
      return;
    }

    try {
      await api.moveTask(project.id, draggedTask.id, { columnId, order });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to move task");
    }
    setDraggedTask(null);
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await api.deleteTask(project.id, taskId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete task");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          {project.description && (
            <p className="text-slate-500 mt-1">{project.description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {project.members.map((m) => (
              <Avatar key={m.id} name={m.user.name} size="sm" className="ring-2 ring-white" />
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => setShowInvite(true)}>
            Invite
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex justify-between">
          {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      <div className="flex gap-4 overflow-x-auto pb-4">
        {project.columns.map((column) => (
          <div
            key={column.id}
            className="flex-shrink-0 w-72"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(column.id, column.tasks.length)}
          >
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="font-semibold text-slate-700 text-sm">
                {column.name}
                <span className="ml-2 text-slate-400 font-normal">
                  {column.tasks.length}
                </span>
              </h3>
            </div>

            <div className="space-y-2 min-h-[200px] bg-slate-100/50 rounded-xl p-2">
              {column.tasks.map((task, index) => (
                <Card
                  key={task.id}
                  className="p-3 cursor-grab active:cursor-grabbing"
                  draggable
                  onDragStart={() => handleDragStart(task)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.stopPropagation();
                    handleDrop(column.id, index);
                  }}
                >
                  <p className="text-sm font-medium text-slate-800">{task.title}</p>
                  {task.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    {task.assignee ? (
                      <Avatar name={task.assignee.name} size="sm" />
                    ) : (
                      <span />
                    )}
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-slate-300 hover:text-red-500 text-xs"
                    >
                      Delete
                    </button>
                  </div>
                </Card>
              ))}

              {addingToColumn === column.id ? (
                <div className="p-2">
                  <Input
                    placeholder="Task title..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTask(column.id)}
                    autoFocus
                  />
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" onClick={() => handleAddTask(column.id)}>
                      Add
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setAddingToColumn(null);
                        setNewTaskTitle("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingToColumn(column.id)}
                  className="w-full p-2 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 rounded-lg transition-colors"
                >
                  + Add task
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={showInvite} onClose={() => setShowInvite(false)} title="Invite teammate">
        <Input
          label="Email address"
          type="email"
          placeholder="colleague@company.com"
          value={inviteEmail}
          onChange={(e) => setInviteEmail(e.target.value)}
        />
        <div className="flex gap-2 mt-4">
          <Button onClick={handleInvite}>Send invite</Button>
          <Button variant="ghost" onClick={() => setShowInvite(false)}>
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
