import { pickRandomCountries, checkCountryAnswer } from "./data/countries.js";
import { pickRandomTrendsPairs } from "./data/trendsPairs.js";
import { resolveTrendsRound } from "./trendsService.js";

const MAX_PLAYERS = 4;
const ROUND_TIME_MS = 20000;
const REVEAL_TIME_MS = 5000;

const PHASES = [
  "lobby",
  "country-1",
  "country-1-reveal",
  "country-2",
  "country-2-reveal",
  "dice-1",
  "dice-1-reveal",
  "dice-2",
  "dice-2-reveal",
  "trends-1",
  "trends-1-reveal",
  "trends-2",
  "trends-2-reveal",
  "finished",
];

function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export class GameRoom {
  constructor(hostId) {
    this.code = generateCode();
    this.hostId = hostId;
    this.players = new Map();
    this.phase = "lobby";
    this.scores = {};
    this.countryRounds = pickRandomCountries(2);
    this.trendsRounds = pickRandomTrendsPairs(2);
    this.trendsResolved = [null, null];
    this.answers = {};
    this.diceRolls = {};
    this.roundEndsAt = null;
    this.timer = null;
    this.onUpdate = null;
  }

  setUpdateCallback(fn) {
    this.onUpdate = fn;
  }

  emitUpdate() {
    this.onUpdate?.(this.getPublicState());
  }

  addPlayer(id, name) {
    if (this.players.size >= MAX_PLAYERS) return { error: "Комната заполнена (макс. 4)" };
    if (this.phase !== "lobby") return { error: "Игра уже началась" };
    if ([...this.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return { error: "Такое имя уже занято" };
    }

    this.players.set(id, { id, name, connected: true });
    this.scores[id] = 0;
    this.emitUpdate();
    return { ok: true };
  }

  removePlayer(id) {
    this.players.delete(id);
    delete this.scores[id];
    if (this.players.size === 0) return "empty";
    if (this.hostId === id) {
      this.hostId = [...this.players.keys()][0];
    }
    this.emitUpdate();
    return "ok";
  }

  startGame(requesterId) {
    if (requesterId !== this.hostId) return { error: "Только хост может начать игру" };
    if (this.players.size < 2) return { error: "Нужно минимум 2 игрока" };
    this.goToPhase("country-1");
    return { ok: true };
  }

  clearTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  scheduleNext(ms, nextPhase) {
    this.clearTimer();
    this.timer = setTimeout(() => this.goToPhase(nextPhase), ms);
  }

  async goToPhase(phase) {
    this.phase = phase;

    // Сбрасываем ответы только при старте нового раунда, не на экране результатов
    if (!phase.endsWith("-reveal") && phase !== "lobby" && phase !== "finished") {
      this.answers = {};
      this.diceRolls = {};
    }

    this.roundEndsAt = null;
    this.clearTimer();

    if (phase.startsWith("country-") && !phase.includes("reveal")) {
      this.roundEndsAt = Date.now() + ROUND_TIME_MS;
      this.scheduleNext(ROUND_TIME_MS, phase + "-reveal");
    }

    if (phase.startsWith("dice-") && !phase.includes("reveal")) {
      this.roundEndsAt = Date.now() + ROUND_TIME_MS;
      this.scheduleNext(ROUND_TIME_MS, phase + "-reveal");
    }

    if (phase.startsWith("trends-") && !phase.includes("reveal")) {
      const idx = phase === "trends-1" ? 0 : 1;
      if (!this.trendsResolved[idx]) {
        this.trendsResolved[idx] = await resolveTrendsRound(this.trendsRounds[idx]);
      }
      this.roundEndsAt = Date.now() + ROUND_TIME_MS;
      this.scheduleNext(ROUND_TIME_MS, phase + "-reveal");
    }

    if (phase.endsWith("-reveal")) {
      this.scoreRound(phase);
      const next = this.getNextPhase(phase);
      this.scheduleNext(REVEAL_TIME_MS, next);
    }

    this.emitUpdate();
  }

  getNextPhase(current) {
    const idx = PHASES.indexOf(current);
    return PHASES[idx + 1] ?? "finished";
  }

  scoreRound(phase) {
    if (phase === "country-1-reveal" || phase === "country-2-reveal") {
      const roundIdx = phase === "country-1-reveal" ? 0 : 1;
      const country = this.countryRounds[roundIdx];
      for (const [pid, answer] of Object.entries(this.answers)) {
        if (checkCountryAnswer(country, answer)) {
          this.scores[pid] = (this.scores[pid] ?? 0) + 1;
        }
      }
    }

    if (phase === "dice-1-reveal" || phase === "dice-2-reveal") {
      const rolls = Object.entries(this.diceRolls).map(([pid, value]) => ({ pid, value }));
      if (rolls.length === 0) return;
      const max = Math.max(...rolls.map((r) => r.value));
      const winners = rolls.filter((r) => r.value === max).map((r) => r.pid);
      for (const pid of winners) {
        this.scores[pid] = (this.scores[pid] ?? 0) + 1;
      }
    }

    if (phase === "trends-1-reveal" || phase === "trends-2-reveal") {
      const roundIdx = phase === "trends-1-reveal" ? 0 : 1;
      const resolved = this.trendsResolved[roundIdx];
      if (!resolved) return;
      for (const [pid, choice] of Object.entries(this.answers)) {
        if (choice === resolved.winner) {
          this.scores[pid] = (this.scores[pid] ?? 0) + 1;
        }
      }
    }
  }

  submitCountryAnswer(playerId, text) {
    if (!this.phase.startsWith("country-") || this.phase.includes("reveal")) {
      return { error: "Сейчас нельзя отвечать" };
    }
    if (this.answers[playerId]) return { error: "Вы уже ответили" };
    this.answers[playerId] = text;
    this.emitUpdate();
    return { ok: true };
  }

  rollDice(playerId) {
    if (!this.phase.startsWith("dice-") || this.phase.includes("reveal")) {
      return { error: "Сейчас нельзя бросать кость" };
    }
    if (this.diceRolls[playerId]) return { error: "Вы уже бросили кость" };
    this.diceRolls[playerId] = Math.floor(Math.random() * 6) + 1;
    this.emitUpdate();
    return { ok: true, value: this.diceRolls[playerId] };
  }

  submitTrendsAnswer(playerId, choice) {
    if (!this.phase.startsWith("trends-") || this.phase.includes("reveal")) {
      return { error: "Сейчас нельзя отвечать" };
    }
    if (choice !== "A" && choice !== "B") return { error: "Неверный выбор" };
    if (this.answers[playerId]) return { error: "Вы уже ответили" };
    this.answers[playerId] = choice;
    this.emitUpdate();
    return { ok: true };
  }

  getPublicState() {
    const players = [...this.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      score: this.scores[p.id] ?? 0,
    }));

    const state = {
      code: this.code,
      hostId: this.hostId,
      phase: this.phase,
      players,
      roundEndsAt: this.roundEndsAt,
      myAnswers: undefined,
    };

    if (this.phase.startsWith("country-")) {
      const roundIdx = this.phase.includes("country-2") ? 1 : 0;
      state.game = {
        type: "country",
        round: roundIdx + 1,
        emojis: this.countryRounds[roundIdx].emojis,
        correctAnswer: this.phase.includes("reveal") ? this.countryRounds[roundIdx].answer : null,
        answers: this.phase.includes("reveal")
          ? Object.fromEntries(
              Object.entries(this.answers).map(([pid, ans]) => [
                pid,
                { text: ans, correct: checkCountryAnswer(this.countryRounds[roundIdx], ans) },
              ])
            )
          : Object.fromEntries(
              Object.entries(this.answers).map(([pid]) => [pid, { submitted: true }])
            ),
      };
    }

    if (this.phase.startsWith("dice-")) {
      state.game = {
        type: "dice",
        round: this.phase.includes("dice-2") ? 2 : 1,
        rolls: this.phase.includes("reveal") ? { ...this.diceRolls } : {},
        submitted: Object.fromEntries(Object.keys(this.diceRolls).map((pid) => [pid, true])),
      };
    }

    if (this.phase.startsWith("trends-")) {
      const roundIdx = this.phase.includes("trends-2") ? 1 : 0;
      const pair = this.trendsRounds[roundIdx];
      const resolved = this.trendsResolved[roundIdx];
      state.game = {
        type: "trends",
        round: roundIdx + 1,
        termA: pair.termA,
        termB: pair.termB,
        winner: this.phase.includes("reveal") ? resolved?.winner : null,
        source: this.phase.includes("reveal") ? resolved?.source : null,
        answers: this.phase.includes("reveal")
          ? Object.fromEntries(
              Object.entries(this.answers).map(([pid, choice]) => [
                pid,
                { choice, correct: choice === resolved?.winner },
              ])
            )
          : Object.fromEntries(
              Object.entries(this.answers).map(([pid, choice]) => [pid, { choice }])
            ),
      };
    }

    if (this.phase === "finished") {
      state.leaderboard = players.sort((a, b) => b.score - a.score);
    }

    return state;
  }

  destroy() {
    this.clearTimer();
  }
}

export { MAX_PLAYERS };
