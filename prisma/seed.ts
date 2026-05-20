import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";

const prisma = new PrismaClient();

async function main() {
  const password = await hashPassword("password123");

  const alice = await prisma.user.upsert({
    where: { email: "alice@taskflow.dev" },
    update: {},
    create: {
      email: "alice@taskflow.dev",
      name: "Alice Chen",
      password,
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@taskflow.dev" },
    update: {},
    create: {
      email: "bob@taskflow.dev",
      name: "Bob Martinez",
      password,
    },
  });

  const project = await prisma.project.create({
    data: {
      name: "Website Redesign",
      description: "Q2 marketing site overhaul",
      ownerId: alice.id,
      members: {
        create: [
          { userId: alice.id, role: "OWNER" },
          { userId: bob.id, role: "MEMBER" },
        ],
      },
      columns: {
        create: [
          { name: "To Do", order: 0 },
          { name: "In Progress", order: 1 },
          { name: "Done", order: 2 },
        ],
      },
    },
    include: { columns: true },
  });

  const [todo, inProgress, done] = project.columns;

  await prisma.task.createMany({
    data: [
      { columnId: todo.id, title: "Audit current pages", order: 0, assigneeId: alice.id },
      { columnId: todo.id, title: "Define new sitemap", order: 1, assigneeId: bob.id },
      { columnId: inProgress.id, title: "Design hero section", order: 0, assigneeId: alice.id },
      { columnId: done.id, title: "Set up project repo", order: 0, assigneeId: bob.id },
    ],
  });

  console.log("Seed complete:");
  console.log("  alice@taskflow.dev / password123");
  console.log("  bob@taskflow.dev / password123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
