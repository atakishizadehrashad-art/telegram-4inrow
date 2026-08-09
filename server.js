const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

const rooms = {};

io.on("connection", (socket) => {
  socket.on("joinGame", ({ roomId, user }) => {
    socket.join(roomId);

    if (!rooms[roomId]) {
      rooms[roomId] = {
        board: Array(6).fill(null).map(() => Array(7).fill(null)),
        players: [],
        turn: 0
      };
    }

    const room = rooms[roomId];

    if (room.players.length < 2 && !room.players.find(p => p.id === socket.id)) {
      room.players.push({
        id: socket.id,
        name: user ? user.first_name : "Oyuncu " + (room.players.length + 1),
        color: room.players.length === 0 ? "red" : "yellow"
      });
    }

    io.to(roomId).emit("updateGame", room);

    socket.on("makeMove", ({ col }) => {
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== room.turn || room.players.length < 2) return;

      for (let r = 5; r >= 0; r--) {
        if (!room.board[r][col]) {
          room.board[r][col] = room.players[playerIndex].color;
          room.turn = room.turn === 0 ? 1 : 0;
          break;
        }
      }
      io.to(roomId).emit("updateGame", room);
    });

    socket.on("restartGame", () => {
      room.board = Array(6).fill(null).map(() => Array(7).fill(null));
      room.turn = 0;
      io.to(roomId).emit("updateGame", room);
    });
  });
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => console.log("Server running on port " + PORT));
