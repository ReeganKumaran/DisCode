const http = require("http");
const path = require("path");
const express = require("express");
const socketio = require("socket.io");
const formatMessage = require("./utils/messages");
const {
  validateJoin,
  getCurrentUser,
  joinUser,
  userLeft,
  getRoomUsers,
} = require("./utils/users");

const app = express();
const server = http.createServer(app);
const io = socketio(server);

const Bot = "DisCode";
const MAX_MESSAGE_LENGTH = 1000;

// Set static folder:
app.use(express.static(path.join(__dirname, "public")));

// Send the current user list of a room to everyone in it:
function emitRoomUsers(room) {
  io.to(room).emit("roomUsers", {
    room,
    users: getRoomUsers(room),
  });
}

// Run when client connects:
io.on("connection", (socket) => {
  socket.on("joinRoom", ({ username, room } = {}) => {
    // A socket can only be in one room at a time.
    if (getCurrentUser(socket.id)) return;

    const error = validateJoin(username, room);
    if (error) {
      socket.emit("joinError", error);
      return;
    }

    const user = joinUser(socket.id, username, room);
    socket.join(user.room);

    // Welcome current user:
    socket.emit(
      "message",
      formatMessage(Bot, `Welcome to DisCode, ${user.username}!`)
    );

    // Broadcast when a user connects:
    socket.broadcast
      .to(user.room)
      .emit(
        "message",
        formatMessage(Bot, `${user.username} has joined the chat`)
      );

    emitRoomUsers(user.room);
  });

  // Listen for chatMessage:
  socket.on("chatMessage", (msg) => {
    const user = getCurrentUser(socket.id);
    if (!user || typeof msg !== "string") return;

    const text = msg.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text) return;

    io.to(user.room).emit("message", formatMessage(user.username, text));
  });

  // Typing indicator:
  socket.on("typing", (isTyping) => {
    const user = getCurrentUser(socket.id);
    if (!user) return;

    socket.broadcast
      .to(user.room)
      .emit("typing", { username: user.username, isTyping: !!isTyping });
  });

  // Runs when client disconnects
  socket.on("disconnect", () => {
    const user = userLeft(socket.id);

    if (user) {
      io.to(user.room).emit(
        "message",
        formatMessage(Bot, `${user.username} has left the chat`)
      );
      io.to(user.room).emit("typing", {
        username: user.username,
        isTyping: false,
      });
      emitRoomUsers(user.room);
    }
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
