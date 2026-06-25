import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { GameRoom } from "./GameRoom.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

const rooms = new Map();
const playerRoom = new Map();

function getRoomForSocket(socket) {
  const code = playerRoom.get(socket.id);
  return code ? rooms.get(code) : null;
}

io.on("connection", (socket) => {
  socket.on("create-room", ({ name }, cb) => {
    const room = new GameRoom(socket.id);
    rooms.set(room.code, room);
    playerRoom.set(socket.id, room.code);

    room.setUpdateCallback((state) => {
      io.to(room.code).emit("room-state", state);
    });

    const result = room.addPlayer(socket.id, name?.trim() || "Игрок");
    if (result.error) {
      cb?.({ error: result.error });
      return;
    }

    socket.join(room.code);
    cb?.({ ok: true, state: room.getPublicState() });
  });

  socket.on("join-room", ({ code, name }, cb) => {
    const room = rooms.get(code?.toUpperCase());
    if (!room) {
      cb?.({ error: "Комната не найдена" });
      return;
    }

    playerRoom.set(socket.id, room.code);
    const result = room.addPlayer(socket.id, name?.trim() || "Игрок");
    if (result.error) {
      playerRoom.delete(socket.id);
      cb?.({ error: result.error });
      return;
    }

    socket.join(room.code);
    cb?.({ ok: true, state: room.getPublicState() });
    room.emitUpdate();
  });

  socket.on("start-game", (_, cb) => {
    const room = getRoomForSocket(socket);
    if (!room) return cb?.({ error: "Вы не в комнате" });
    const result = room.startGame(socket.id);
    cb?.(result);
    if (result.ok) room.emitUpdate();
  });

  socket.on("submit-country", ({ answer }, cb) => {
    const room = getRoomForSocket(socket);
    if (!room) return cb?.({ error: "Вы не в комнате" });
    cb?.(room.submitCountryAnswer(socket.id, answer));
  });

  socket.on("roll-dice", (_, cb) => {
    const room = getRoomForSocket(socket);
    if (!room) return cb?.({ error: "Вы не в комнате" });
    cb?.(room.rollDice(socket.id));
  });

  socket.on("submit-trends", ({ choice }, cb) => {
    const room = getRoomForSocket(socket);
    if (!room) return cb?.({ error: "Вы не в комнате" });
    cb?.(room.submitTrendsAnswer(socket.id, choice));
  });

  socket.on("disconnect", () => {
    const code = playerRoom.get(socket.id);
    if (!code) return;

    const room = rooms.get(code);
    if (!room) return;

    const status = room.removePlayer(socket.id);
    playerRoom.delete(socket.id);

    if (status === "empty") {
      room.destroy();
      rooms.delete(code);
    }
  });
});

const clientDist = path.join(__dirname, "../client/dist");
app.use(express.static(clientDist));
app.get("*", (_, res) => {
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) res.status(404).send("Запустите клиент: npm run dev");
  });
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Сервер: http://localhost:${PORT}`);
});
