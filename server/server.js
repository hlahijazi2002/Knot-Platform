import express from "express";
import cors from "cors";
import "dotenv/config";
import http from "http";
import { clerkMiddleware, verifyToken } from "@clerk/express";

import connectDB from "./configs/db.js";
import { initializeSocket } from "./configs/socket.js";
import { inngest, functions } from "./inggest/index.js";
import { serve } from "inngest/express";

import userRouter from "./routes/userRoutes.js";
import postRouter from "./routes/postRoutes.js";
import storyRouter from "./routes/storyRouter.js";
import messageRoutes from "./routes/messageRoutes.js";

const app = express();
const httpServer = http.createServer(app);

const io = initializeSocket(httpServer);

// Authenticate Socket.IO connections using Clerk
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const session = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
    });

    socket.userId = session.sub;
    next();
  } catch (error) {
    console.error("Socket authentication error:", error.message);
    next(new Error("Invalid authentication token"));
  }
});

await connectDB();

app.use(express.json());
app.use(cors());
app.use(clerkMiddleware());

app.get("/", (req, res) => res.send("server is running"));

app.use("/api/inngest", serve({ client: inngest, functions }));
app.use("/api/user", userRouter);
app.use("/api/post", postRouter);
app.use("/api/story", storyRouter);
app.use("/api/message", messageRoutes);

io.on("connection", (socket) => {
  socket.join(socket.userId);
  console.log("User connected:", socket.userId);

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.userId);
  });
});

const PORT = process.env.PORT || 4000;

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
