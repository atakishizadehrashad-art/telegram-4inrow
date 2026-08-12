const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(path.join(__dirname, "public")));

const rooms = {};

io.on("connection", (socket) => {
  let currentRoom = null;
  let userId = null;

  socket.on("joinGame", ({ roomId, user }) => {
    currentRoom = roomId || "default_room";
    // Telegram User ID varsa ondan, yoxdursa kecici ID-den istifade edirik
    userId = (user && user.id) ? user.id : socket.id;
    const userName = (user && user.first_name) ? user.first_name : "Oyuncu";

    socket.join(currentRoom);

    if (!rooms[currentRoom]) {
      rooms[currentRoom] = {
        board: Array(6).fill(null).map(() => Array(7).fill(null)),
        players: [],
        turn: 0
      };
    }

    const room = rooms[currentRoom];

    // Oyunçunun artıq otaqda olub-olmadığını yoxlayırıq
    let player = room.players.find(p => p.id === userId);

    if (!player && room.players.length < 2) {
      player = {
        id: userId,
        name: userName,
        color: room.players.length === 0 ? "red" : "yellow"
      };
      room.players.push(player);
    } else if (player) {
      player.name = userName; // Yenidən qoşulduqda adı yenilə
    }

    io.to(currentRoom).emit("updateGame", room);
  });

  socket.on("makeMove", ({ col }) => {
    if (!currentRoom || !rooms[currentRoom]) return;
    const room = rooms[currentRoom];

    if (room.players.length < 2) return;

    // Sıranın bu oyunçuda olub-olmadığını yoxlayırıq
    const playerIndex = room.players.findIndex(p => p.id === userId);
    if (playerIndex === -1 || playerIndex !== room.turn) return;

    // Gediş etmək
    for (let r = 5; r >= 0; r--) {
      if (!room.board[r][col]) {
        room.board[r][col] = room.players[playerIndex].color;
        room.turn = room.turn === 0 ? 1 : 0;
        break;
      }
    }

    io.to(currentRoom).emit("updateGame", room);
  });

  socket.on("restartGame", () => {
    if (!currentRoom || !rooms[currentRoom]) return;
    const room = rooms[currentRoom];
    room.board = Array(6).fill(null).map(() => Array(7).fill(null));
    room.turn = 0;
    io.to(currentRoom).emit("updateGame", room);
  });
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => console.log("Server running on port " + PORT));
