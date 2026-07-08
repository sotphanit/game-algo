import { useState, useCallback } from "react";

// ============================================================
//  ROCK - PAPER - SCISSORS  vs  MINIMAX AI
//  Structured exactly like the lecture slides:
//    value(state)      -> dispatch  (terminal / MAX / MIN)
//    maxValue(state)   -> v = -inf; v = max(v, value(succ))
//    minValue(state)   -> v = +inf; v = min(v, value(succ))
//  RPS is a simultaneous zero-sum game, so pure minimax
//  (worst-case) values every root move at -1: the rational
//  opponent can always counter. The AI therefore breaks the
//  tie with an OPPONENT MODEL: it predicts your next move
//  from your move-frequency history and plays the best
//  response (highest expected utility).
// ============================================================

const MOVES = ["rock", "paper", "scissors"];
const EMOJI = { rock: "✊", paper: "✋", scissors: "✌️" };
const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };
const COUNTER = { rock: "paper", paper: "scissors", scissors: "rock" };

// Utility from the AI (MAX) point of view: +1 win, 0 draw, -1 loss
function utility(aiMove, playerMove) {
  if (aiMove === playerMove) return 0;
  return BEATS[aiMove] === playerMove ? 1 : -1;
}

// ---------- Minimax (dispatch style, as in the slides) ----------
function isTerminal(state) {
  return state.aiMove !== null && state.playerMove !== null;
}

function value(state) {
  if (isTerminal(state)) return utility(state.aiMove, state.playerMove);
  if (state.toMove === "MAX") return maxValue(state);
  return minValue(state);
}

function maxValue(state) {
  let v = -Infinity;
  for (const m of MOVES) {
    v = Math.max(v, value({ toMove: "MIN", aiMove: m, playerMove: null }));
  }
  return v;
}

function minValue(state) {
  let v = Infinity;
  for (const m of MOVES) {
    v = Math.min(v, value({ toMove: null, aiMove: state.aiMove, playerMove: m }));
  }
  return v;
}

// Full tree analysis for one decision (for display + choice)
function analyze(history) {
  const total = MOVES.reduce((s, m) => s + history[m], 0);
  // Predicted probability of each player move (uniform when no history)
  const probs = {};
  for (const m of MOVES) probs[m] = total === 0 ? 1 / 3 : history[m] / total;

  const branches = MOVES.map((ai) => {
    // MIN layer: leaf utilities for every player reply
    const leaves = MOVES.map((p) => ({ playerMove: p, u: utility(ai, p) }));
    const minimax = minValue({ toMove: "MIN", aiMove: ai, playerMove: null });
    // Expected utility under the opponent model (tie-breaker)
    const expected = MOVES.reduce((s, p) => s + probs[p] * utility(ai, p), 0);
    return { aiMove: ai, leaves, minimax, expected };
  });

  const rootValue = Math.max(...branches.map((b) => b.minimax));

  // Choose: argmax expected utility; random among ties
  const best = Math.max(...branches.map((b) => b.expected));
  const candidates = branches.filter((b) => b.expected >= best - 1e-9);
  const choice = candidates[Math.floor(Math.random() * candidates.length)].aiMove;

  return { branches, rootValue, probs, choice, total };
}

// ---------- UI ----------
const fmt = (n) => (n >= 0 ? "+" : "") + n.toFixed(2);

export default function Home() {
  const [history, setHistory] = useState({ rock: 0, paper: 0, scissors: 0 });
  const [score, setScore] = useState({ you: 0, ai: 0, draw: 0 });
  const [round, setRound] = useState(null); // { playerMove, aiMove, result, analysis }
  const [log, setLog] = useState([]);

  const play = useCallback(
    (playerMove) => {
      // AI decides from PAST history only — it never sees your current pick.
      const analysis = analyze(history);
      const aiMove = analysis.choice;
      const u = utility(aiMove, playerMove);
      const result = u === 0 ? "draw" : u === 1 ? "ai" : "you";

      setScore((s) => ({ ...s, [result]: s[result] + 1 }));
      setHistory((h) => ({ ...h, [playerMove]: h[playerMove] + 1 }));
      setRound({ playerMove, aiMove, result, analysis });
      setLog((l) => [{ playerMove, aiMove, result }, ...l].slice(0, 12));
    },
    [history]
  );

  const reset = () => {
    setHistory({ rock: 0, paper: 0, scissors: 0 });
    setScore({ you: 0, ai: 0, draw: 0 });
    setRound(null);
    setLog([]);
  };

  const banner =
    round == null
      ? null
      : round.result === "draw"
      ? { text: "DRAW", cls: "text-slate-300" }
      : round.result === "you"
      ? { text: "YOU WIN THE ROUND", cls: "text-yellow-300" }
      : { text: "AI WINS THE ROUND", cls: "text-red-400" };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-mono px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="text-center mb-8">
          <p className="text-cyan-400 text-xs tracking-widest uppercase mb-2">
            Adversarial Search · Behavior from Computation
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            ✊ ✋ ✌️ <span className="text-yellow-300">vs Minimax</span>
          </h1>
          <p className="text-slate-400 text-sm mt-3 max-w-xl mx-auto leading-relaxed">
            You are MIN. The machine is MAX. It searches the game tree with
            minimax, then breaks the tie by modeling your habits.
          </p>
        </header>

        {/* Scoreboard */}
        <div className="grid grid-cols-3 gap-3 mb-8 text-center">
          <div className="bg-slate-900 border border-cyan-800 rounded-xl py-4">
            <div className="text-2xl font-bold text-cyan-300">{score.you}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">You (MIN)</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl py-4">
            <div className="text-2xl font-bold text-slate-300">{score.draw}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Draws</div>
          </div>
          <div className="bg-slate-900 border border-red-900 rounded-xl py-4">
            <div className="text-2xl font-bold text-red-400">{score.ai}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">AI (MAX)</div>
          </div>
        </div>

        {/* Move buttons */}
        <div className="flex justify-center gap-4 mb-8">
          {MOVES.map((m) => (
            <button
              key={m}
              onClick={() => play(m)}
              className="group bg-slate-900 border-2 border-slate-700 hover:border-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-300 rounded-2xl w-24 h-24 sm:w-28 sm:h-28 flex flex-col items-center justify-center transition-colors"
            >
              <span className="text-4xl group-hover:scale-110 transition-transform">
                {EMOJI[m]}
              </span>
              <span className="text-xs uppercase tracking-wider text-slate-400 mt-2">
                {m}
              </span>
            </button>
          ))}
        </div>

        {/* Round result */}
        {round && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 text-center">
            <div className="flex items-center justify-center gap-8 text-5xl mb-3">
              <div>
                <div>{EMOJI[round.playerMove]}</div>
                <div className="text-xs text-cyan-300 mt-2 uppercase tracking-wider">You</div>
              </div>
              <div className="text-xl text-slate-500">vs</div>
              <div>
                <div>{EMOJI[round.aiMove]}</div>
                <div className="text-xs text-red-400 mt-2 uppercase tracking-wider">AI</div>
              </div>
            </div>
            <div className={`text-lg font-bold tracking-widest ${banner.cls}`}>
              {banner.text}
            </div>
          </div>
        )}

        {/* Minimax tree visualization */}
        {round && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8">
            <h2 className="text-sm uppercase tracking-widest text-cyan-400 mb-1">
              Inside the AI · game tree for this round
            </h2>
            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
              Root value = max over MAX branches = {round.analysis.rootValue}. Pure
              minimax scores every move −1 (a rational opponent always counters),
              so the AI breaks the tie with expected utility E[u] from your move
              frequencies — computed before it saw your pick.
            </p>

            {/* Root node */}
            <div className="flex justify-center mb-4">
              <div className="px-4 py-1.5 rounded-lg bg-cyan-950 border border-cyan-700 text-cyan-300 text-xs">
                ▲ MAX (AI to move) · v = {round.analysis.rootValue}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {round.analysis.branches.map((b) => {
                const chosen = b.aiMove === round.aiMove;
                return (
                  <div
                    key={b.aiMove}
                    className={`rounded-xl border p-4 ${
                      chosen
                        ? "border-yellow-300 bg-yellow-300/5"
                        : "border-slate-700 bg-slate-950"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-2xl">{EMOJI[b.aiMove]}</span>
                      {chosen && (
                        <span className="text-[10px] uppercase tracking-wider text-yellow-300 border border-yellow-300 rounded px-1.5 py-0.5">
                          chosen
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-red-400 mb-2">
                      ▼ MIN (your reply) · v = {b.minimax}
                    </div>
                    {/* Leaves */}
                    <div className="space-y-1 mb-3">
                      {b.leaves.map((leaf) => (
                        <div
                          key={leaf.playerMove}
                          className="flex justify-between text-xs text-slate-400"
                        >
                          <span>
                            you {EMOJI[leaf.playerMove]} {leaf.playerMove}
                          </span>
                          <span
                            className={
                              leaf.u > 0
                                ? "text-green-400"
                                : leaf.u < 0
                                ? "text-red-400"
                                : "text-slate-500"
                            }
                          >
                            u = {leaf.u > 0 ? "+" : ""}
                            {leaf.u}
                          </span>
                        </div>
                      ))}
                    </div>
                    {/* Expected utility bar */}
                    <div className="text-xs text-slate-300 mb-1">
                      E[u] = <span className="text-yellow-300">{fmt(b.expected)}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                      <div
                        className="h-full bg-yellow-300 transition-all duration-500"
                        style={{ width: `${((b.expected + 1) / 2) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Opponent model */}
            <div className="mt-5 pt-4 border-t border-slate-800">
              <div className="text-xs uppercase tracking-widest text-slate-500 mb-2">
                Opponent model · P(your next move) from {round.analysis.total} past
                move{round.analysis.total === 1 ? "" : "s"}
              </div>
              <div className="flex gap-4 text-xs text-slate-300">
                {MOVES.map((m) => (
                  <span key={m}>
                    {EMOJI[m]} {(round.analysis.probs[m] * 100).toFixed(0)}%
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* History + reset */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            {log.length === 0 ? (
              <span className="text-xs text-slate-600">
                No rounds yet — pick a move to start.
              </span>
            ) : (
              log.map((r, i) => (
                <span
                  key={i}
                  title={`you ${r.playerMove} vs ai ${r.aiMove}`}
                  className={`text-sm px-2 py-1 rounded border ${
                    r.result === "you"
                      ? "border-cyan-700 text-cyan-300"
                      : r.result === "ai"
                      ? "border-red-900 text-red-400"
                      : "border-slate-800 text-slate-500"
                  }`}
                >
                  {EMOJI[r.playerMove]}·{EMOJI[r.aiMove]}
                </span>
              ))
            )}
          </div>
          <button
            onClick={reset}
            className="text-xs uppercase tracking-widest text-slate-400 border border-slate-700 hover:border-slate-400 hover:text-slate-200 rounded-lg px-4 py-2 transition-colors"
          >
            Reset game
          </button>
        </div>

        <footer className="text-center text-[11px] text-slate-600 mt-10 leading-relaxed">
          value(state) → dispatch · max-value: v = max(v, value(succ)) ·
          min-value: v = min(v, value(succ))
        </footer>
      </div>
    </div>
  );
}