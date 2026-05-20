"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Modal, Input, Badge } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface ProjectListItem {
  id: string;
  name: string;
  description: string | null;
  role: string;
  memberCount: number;
  updatedAt: string;
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const loadProjects = () => {
    api
      .getProjects()
      .then(({ projects }) => setProjects(projects as ProjectListItem[]))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) return;
    try {
      const { project } = await api.createProject(name.trim(), description.trim() || undefined);
      setShowCreate(false);
      setName("");
      setDescription("");
      window.location.href = `/projects/${project.id}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create project");
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-slate-500 text-sm mt-1">Your team workspaces</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>New project</Button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      {loading ? (
        <div className="text-slate-400 animate-pulse">Loading projects...</div>
      ) : projects.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-slate-500">No projects yet. Create your first one!</p>
          <Button className="mt-4" onClick={() => setShowCreate(true)}>
            Create project
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="p-5 h-full hover:border-indigo-200 transition-colors">
                <h3 className="font-semibold text-slate-900">{project.name}</h3>
                {project.description && (
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                    {project.description}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-4">
                  <Badge variant="info">{project.role}</Badge>
                  <span className="text-xs text-slate-400">
                    {project.memberCount} members
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Updated {formatDate(project.updatedAt)}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create project"
      >
        <div className="space-y-4">
          <Input
            label="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Website Redesign"
            autoFocus
          />
          <Input
            label="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What's this project about?"
          />
          <div className="flex gap-2">
            <Button onClick={handleCreate}>Create</Button>
            <Button variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
