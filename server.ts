import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import { verifyToken } from "@/lib/auth";
import authRoutes from "@/server/routes/auth";
import { createProjectRoutes } from "@/server/routes/projects";
import { createTaskRoutes } from "@/server/routes/tasks";

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "3000", 10);

const nextApp = next({ dev });
const handle = nextApp.getRequestHandler();

nextApp.prepare().then(() => {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);

  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/projects", createProjectRoutes(io));
  app.use("/api/projects", createTaskRoutes(io));

  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string;
    if (!token) return next(new Error("Authentication required"));

    const payload = verifyToken(token, process.env.JWT_SECRET!);
    if (!payload) return next(new Error("Invalid token"));

    socket.data.userId = payload.userId;
    next();
  });

  io.on("connection", (socket) => {
    socket.on("join:project", (projectId: string) => {
      socket.join(`project:${projectId}`);
    });

    socket.on("leave:project", (projectId: string) => {
      socket.leave(`project:${projectId}`);
    });
  });

  app.all("*", (req, res) => {
    const parsedUrl = parse(req.url!, true);
    return handle(req, res, parsedUrl);
  });

  httpServer.listen(port, () => {
    console.log(`> TaskFlow ready on http://localhost:${port}`);
  });
});
