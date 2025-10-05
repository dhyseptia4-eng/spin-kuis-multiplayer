// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

/**
 * Struktur state per room:
 * rooms = {
 *   roomId: {
 *     questions: [{pertanyaan,jawaban}, ...],
 *     originalQuestions: [...],
 *     current: { index: number|null, item: object|null },
 *     players: { socketId: { name, score } },
 *     submissions: { socketId: answerString }
 *   }
 * }
 */
const rooms = {};

const DEFAULT_QUESTIONS = [
  {pertanyaan: "Apa ibukota Indonesia?", jawaban: "Jakarta"},
  {pertanyaan: "Planet terdekat dari matahari?", jawaban: "Merkurius"},
  {pertanyaan: "Gunung tertinggi di dunia?", jawaban: "Gunung Everest"},
  {pertanyaan: "Hewan nasional Australia?", jawaban: "Kanguru"},
  {pertanyaan: "Penemu bola lampu?", jawaban: "Thomas Edison"},
  {pertanyaan: "Negara dengan menara Eiffel?", jawaban: "Prancis"},
  {pertanyaan: "Lambang kimia air?", jawaban: "H₂O"},
  {pertanyaan: "Penulis Harry Potter?", jawaban: "J.K. Rowling"},
  {pertanyaan: "Negara mata uang Yen?", jawaban: "Jepang"},
  {pertanyaan: "Planet terbesar di tata surya?", jawaban: "Jupiter"}
];

function ensureRoom(roomId) {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      questions: JSON.parse(JSON.stringify(DEFAULT_QUESTIONS)),
      originalQuestions: JSON.parse(JSON.stringify(DEFAULT_QUESTIONS)),
      current: { index: null, item: null },
      players: {}, // socketId -> { name, score }
      submissions: {}
    };
  }
}

io.on("connection", socket => {
  const { room = "main", name = null, host = "0" } = socket.handshake.query;
  ensureRoom(room);
  socket.join(room);

  // add player slot
  rooms[room].players[socket.id] = { name: name || `Pemain`, score: 0 };
  console.log(`${socket.id} joined ${room}`);

  // send current state to the new client
  io.to(socket.id).emit("state", {
    players: rooms[room].players,
    questionsLeft: rooms[room].questions.length,
    current: rooms[room].current
  });

  // broadcast player list update
  io.to(room).emit("playersUpdate", rooms[room].players);

  // update name
  socket.on("updateName", newName => {
    if (rooms[room] && rooms[room].players[socket.id]) {
      rooms[room].players[socket.id].name = newName || "Pemain";
      io.to(room).emit("playersUpdate", rooms[room].players);
    }
  });

  // host triggers spin
  socket.on("spin", () => {
    const r = rooms[room];
    if (!r || r.questions.length === 0) return;
    const idx = Math.floor(Math.random() * r.questions.length);
    const item = r.questions[idx];
    r.current = { index: idx, item };
    r.submissions = {};
    io.to(room).emit("spinToIndex", {
      index: idx,
      questionsCount: r.questions.length,
      pertanyaan: item.pertanyaan
    });
    io.to(room).emit("questionsLeft", r.questions.length);
  });

  // client submits answer
  socket.on("submitAnswer", answer => {
    const r = rooms[room];
    if (!r || !r.current.item) return;
    r.submissions[socket.id] = (answer || "").trim();
    io.to(room).emit("submissionsUpdate", Object.keys(r.submissions).length);
  });

  // host reveals answers
  socket.on("reveal", () => {
    const r = rooms[room];
    if (!r || !r.current.item) return;
    const correct = (r.current.item.jawaban || "").trim().toLowerCase();

    const results = {};
    Object.keys(r.players).forEach(sid => {
      const name = r.players[sid].name;
      const sub = (r.submissions[sid] || "").trim();
      const isCorrect = sub.toLowerCase() === correct && sub !== "";
      if (isCorrect) r.players[sid].score = (r.players[sid].score || 0) + 1;
      results[sid] = { name, answer: sub || "-", correct: isCorrect, score: r.players[sid].score };
    });

    // broadcast reveal + updated scores
    io.to(room).emit("revealResult", {
      correctAnswer: r.current.item.jawaban,
      results,
      players: r.players
    });
  });

  // host eliminates current question
  socket.on("eliminate", () => {
    const r = rooms[room];
    if (!r || !r.current.item) return;
    if (r.current.index !== null) {
      r.questions.splice(r.current.index, 1);
    }
    r.current = { index: null, item: null };
    io.to(room).emit("eliminated", { questionsLeft: r.questions.length });
    io.to(room).emit("playersUpdate", r.players);
  });

  // host reset questions
  socket.on("resetQuestions", () => {
    const r = rooms[room];
    if (!r) return;
    r.questions = JSON.parse(JSON.stringify(r.originalQuestions));
    r.current = { index: null, item: null };
    r.submissions = {};
    io.to(room).emit("questionsLeft", r.questions.length);
    io.to(room).emit("playersUpdate", r.players);
  });

  // host reset scores
  socket.on("resetScores", () => {
    const r = rooms[room];
    if (!r) return;
    Object.keys(r.players).forEach(sid => r.players[sid].score = 0);
    io.to(room).emit("playersUpdate", r.players);
  });

  socket.on("disconnect", () => {
    const r = rooms[room];
    if (r) {
      delete r.players[socket.id];
      delete r.submissions[socket.id];
      io.to(room).emit("playersUpdate", r.players);
    }
    console.log(`${socket.id} disconnected from ${room}`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
