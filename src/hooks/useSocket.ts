"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import type { SocketEvent } from "@/lib/types";

export function useSocket(
  token: string | null,
  projectId: string | null,
  onEvent: (event: SocketEvent) => void
) {
  const socketRef = useRef<Socket | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!token || !projectId) return;

    const socket = io({
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join:project", projectId);
    });

    socket.on("project:event", (event: SocketEvent) => {
      onEventRef.current(event);
    });

    return () => {
      socket.emit("leave:project", projectId);
      socket.disconnect();
    };
  }, [token, projectId]);
}
