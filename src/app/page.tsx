"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui";

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">TF</span>
            </div>
            <span className="font-semibold text-lg">TaskFlow</span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link href="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link href="/signup">
                  <Button>Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold text-slate-900 tracking-tight">
          Ship work together,
          <br />
          <span className="text-indigo-600">in real time</span>
        </h1>
        <p className="mt-6 text-xl text-slate-500 max-w-2xl mx-auto">
          TaskFlow is a lightweight team task manager with Kanban boards,
          live collaboration, and project workspaces — like a mini Jira meets Trello.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link href={user ? "/dashboard" : "/signup"}>
            <Button size="lg">
              {user ? "Open Dashboard" : "Start for free"}
            </Button>
          </Link>
        </div>

        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          {[
            {
              title: "Kanban boards",
              desc: "Drag tasks across To Do, In Progress, and Done columns.",
            },
            {
              title: "Realtime sync",
              desc: "See teammates move cards instantly with Socket.IO.",
            },
            {
              title: "Team workspaces",
              desc: "Create projects and invite members by email.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-6 bg-white rounded-xl border border-slate-200"
            >
              <h3 className="font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-slate-500 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
