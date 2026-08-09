const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get("/", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="az">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>4 in a Row</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <script src="/socket.io/socket.io.js"></script>
  <style>
    body { font-family: sans-serif; text-align: center; background: #18222d; color: white; margin: 0; padding: 20px; }
    #status { font-size: 18px; margin-bottom: 15px; color: #64b5f6; font-weight: bold; }
    #board { display: grid; grid-template-columns: repeat(7, 42px); grid-gap: 6px; justify-content: center; background: #0e1621; padding: 12px; border-radius: 12px; margin: 0 auto; width: fit-content; }
    .cell { width: 42px; height: 42px; background: #242f3d; border-radius: 50%; cursor: pointer; }
    .cell.red { background: #e53935; }
    .cell.yellow { background: #fdd835; }
    button { margin-top: 20px; padding: 12px 24px; font-size: 15px; border: none; border-radius: 8px; background: #248bcf; color: white; cursor: pointer; font-weight: bold; }
  </style>
</head>
<body>
  <h2>4 in a Row</h2>
  <div id="status">Oyuna qoşulun...</div>
  <div id="board"></div>
  <button onclick="restart()">Yenidən Başla</button>

  <script>
    const tg = window.Telegram.WebApp;
    tg.expand();

    const socket = io();
    const urlParams = new URLSearchParams(window.location.search);
    let roomId = urlParams.get('startapp') || "default_room";
    
    const user = tg.initDataUnsafe?.user || { first_name: "Oyunçu" };
    socket.emit("joinGame", { roomId, user });

    const statusDiv = document.getElementById("status");
    const boardDiv = document.getElementById("board");

    socket.on("updateGame", (room) => {
      boardDiv.innerHTML = "";
      if (room.players.length < 2) {
        statusDiv.innerText = "İkinci oyunçu gözlənilir...";
      } else {
        const turnPlayer = room.players[room.turn];
        statusDiv.innerText = "Növbə: " + turnPlayer.name;
      }

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 7; c++) {
          const cell = document.createElement("div");
          cell.className = "cell " + (room.board[r][c] || "");
          cell.onclick = () => socket.emit("makeMove", { col: c });
          boardDiv.appendChild(cell);
        }
      }
    });

    function restart() { socket.emit("restartGame"); }
  </script>
</body>
</html>
  `);
});
