import "dotenv/config";
import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { Server } from "socket.io";

import prisma from "./lib/prisma";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;
// when using middleware `hostname` and `port` must be provided below
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    const { pathname } = parsedUrl;

    if (pathname?.includes('socket.io')) {
      return;
    }

    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    path: "/socket.io",
    addTrailingSlash: false,
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-room", (roomId) => {
      socket.join(roomId);
      console.log(`Socket ${socket.id} joined room ${roomId}`);
    });

    socket.on("send-message", async (data) => {
      try {
        // Save to database
        const savedMessage = await prisma.message.create({
          data: {
            content: data.content,
            senderId: data.senderId,
            conversationId: data.conversationId,
          },
          include: {
            sender: {
              select: {
                username: true,
              }
            }
          }
        });

        // Broadcast the saved message with all necessary fields
        io.to(data.conversationId).emit("receive-message", savedMessage);
      } catch (error) {
        console.error("Error saving message:", error);
      }
    });

    socket.on("typing", ({ conversationId, username }) => {
      socket.to(conversationId).emit("user-typing", { username });
    });

    socket.on("stop-typing", ({ conversationId }) => {
      socket.to(conversationId).emit("user-stop-typing");
    });

    // WebRTC Signaling
    socket.on("call-user", (data) => {
      io.to(data.userToCall).emit("incoming-call", {
        from: data.from,
        name: data.name,
        signal: data.signalData,
        type: data.type
      });
    });

    socket.on("answer-call", (data) => {
      io.to(data.to).emit("call-accepted", data.signal);
    });

    socket.on("end-call", ({ to }) => {
      io.to(to).emit("call-ended");
    });

    socket.on("ice-candidate", (data) => {
      io.to(data.to).emit("ice-candidate", {
        candidate: data.candidate,
        from: socket.id, // Or user id if preferred, but 'to' uses user id
      });
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  httpServer
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});
