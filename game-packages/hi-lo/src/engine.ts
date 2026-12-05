/**
 * HI-LO pure TypeScript game engine.
 *
 * Standard 52-card deck (no jokers, Ace is highest: 2 < 3 < ... < 10 < J < Q < K < A),
 * shuffled with Fisher-Yates using crypto.getRandomValues (with Math.random fallback)
 * without replacement within each round.
 *
 * Equal rank rule: If the revealed card has the exact same rank as the current card,
 * it is treated as a PUSH — streak and multiplier are preserved, no win or loss is
 * recorded for that prediction, and the revealed card becomes the new current card.
 */

export type Suit = "H" | "D" | "C" | "S";
export type Prediction = "higher" | "lower";

export type GamePhase =
  | "initial"
  | "active"
  | "revealing"
  | "correct"
  | "incorrect"
  | "tie"
  | "collected";

export interface Card {
  id: string;
  rank: number; // 2..14 (11=J, 12=Q, 13=K, 14=A)
  suit: Suit;
}

export interface RoundHistoryItem {
  id: string;
  round: number;
  startingCard: Card;
  finalCard: Card;
  bestStreak: number;
  bet: number;
  multiplier: number;
  payout: number;
  outcome: "won" | "lost";
  timestamp: number;
}

export const SUITS: readonly Suit[] = ["S", "H", "D", "C"];
export const SUIT_NAMES: Record<Suit, string> = {
  S: "Spades",
  H: "Hearts",
  D: "Diamonds",
  C: "Clubs",
};
export const SUIT_SYMBOLS: Record<Suit, string> = {
  S: "♠",
  H: "♥",
  D: "♦",
  C: "♣",
};

export const RANK_LABEL: Record<number, string> = {
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};

export const RANK_NAME: Record<number, string> = {
  11: "Jack",
  12: "Queen",
  13: "King",
  14: "Ace",
};

export const rankLabel = (rank: number): string => RANK_LABEL[rank] ?? String(rank);
export const rankName = (rank: number): string => RANK_NAME[rank] ?? String(rank);
export const formatCardShort = (card: Card): string => `${rankLabel(card.rank)}${SUIT_SYMBOLS[card.suit]}`;
export const formatCardFull = (card: Card): string => `${rankName(card.rank)} of ${SUIT_NAMES[card.suit]}`;

export const MIN_BET = 10;
export const MAX_BET = 5000;
export const BET_STEP = 10;
export const DEFAULT_BET = 50;
export const QUICK_BETS: readonly number[] = [10, 50, 100, 250, 500];

/**
 * Transparent frontend-only demo multiplier progression.
 * Streak N gives MULTIPLIER_TABLE[N] (e.g. 1st correct call -> 1.30x).
 * Beyond streak 10, each additional consecutive correct prediction adds +5.00x.
 */
export const MULTIPLIER_TABLE: readonly number[] = [
  1.0,  // 0: Round start
  1.3,  // 1
  1.7,  // 2
  2.25, // 3
  3.0,  // 4
  4.0,  // 5
  5.5,  // 6
  7.5,  // 7
  10.0, // 8
  13.5, // 9
  18.0, // 10
];

export const round2 = (n: number): number => Math.round(n * 100) / 100;

export function multiplierForStreak(streak: number): number {
  if (streak <= 0) return 1.0;
  if (streak < MULTIPLIER_TABLE.length) return MULTIPLIER_TABLE[streak];
  return round2(MULTIPLIER_TABLE[MULTIPLIER_TABLE.length - 1] + (streak - (MULTIPLIER_TABLE.length - 1)) * 5.0);
}

/** Uniform random integer in [0, n) using crypto.getRandomValues with rejection sampling. */
export function secureInt(n: number): number {
  const c = typeof globalThis !== "undefined" ? (globalThis as { crypto?: Crypto }).crypto : undefined;
  if (c?.getRandomValues) {
    const max = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do c.getRandomValues(buf);
    while (buf[0] >= max);
    return buf[0] % n;
  }
  return Math.floor(Math.random() * n);
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ id: `${rank}${suit}`, rank, suit });
    }
  }
  return deck;
}

export function shuffleDeck(cards: Card[], rand: (n: number) => number = secureInt): Card[] {
  const copy = cards.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export type PredictionOutcome = "correct" | "incorrect" | "tie";

export function evaluatePrediction(current: Card, next: Card, prediction: Prediction): PredictionOutcome {
  if (next.rank === current.rank) return "tie";
  if (prediction === "higher") return next.rank > current.rank ? "correct" : "incorrect";
  return next.rank < current.rank ? "correct" : "incorrect";
}

export interface HiLoSnapshot {
  v: number;
  phase: GamePhase;
  round: number;
  balance: number;
  bet: number;
  activeBet: number;
  startingCard: Card | null;
  currentCard: Card | null;
  nextCard: Card | null;
  nextFaceUp: boolean;
  lastPrediction: Prediction | null;
  lastOutcome: PredictionOutcome | null;
  streak: number;
  bestStreak: number;
  successfulPredictions: number;
  currentMultiplier: number;
  nextMultiplier: number;
  currentReward: number;
  potentialReward: number;
  deckRemaining: number;
  trail: Card[];
  history: RoundHistoryItem[];
  note: string;
  /** Key incremented whenever a new card is promoted into the current slot so UI transitions feel crisp. */
  cardTransitionKey: number;
}

export type HiLoEvent =
  | { type: "roundStart"; round: number; card: Card; bet: number }
  | { type: "revealStart"; prediction: Prediction }
  | { type: "cardFlipped"; prediction: Prediction; outcome: PredictionOutcome; nextCard: Card; streak: number }
  | { type: "advanceCard"; card: Card }
  | { type: "roundLost"; round: number; streak: number; bet: number; currentCard: Card; nextCard: Card; prediction: Prediction }
  | { type: "roundCollected"; round: number; streak: number; bet: number; payout: number; multiplier: number }
  | { type: "betChange"; bet: number }
  | { type: "error"; message: string };

const STORAGE_KEYS = {
  bestStreak: "sv-hilo-best-streak",
  history: "sv-hilo-history",
  totalWins: "sv-hilo-total-wins",
} as const;

const TIMING = {
  anticipationMs: 140,
  flipRevealMs: 560,
  correctHoldMs: 740,
  tieHoldMs: 880,
} as const;

function readStoredBestStreak(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.bestStreak);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function readStoredTotalWins(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.totalWins);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function readStoredHistory(): RoundHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 20);
  } catch {
    return [];
  }
}

export class HiLoEngine {
  onEvent?: (event: HiLoEvent) => void;

  private listeners = new Set<() => void>();
  private snap: HiLoSnapshot;
  private rand: (n: number) => number;
  private reduceMotion = false;

  private v = 0;
  private phase: GamePhase = "initial";
  private round = 0;
  private balance: number;
  private bet = DEFAULT_BET;
  private activeBet = 0;
  private deck: Card[] = [];
  private startingCard: Card | null = null;
  private currentCard: Card | null = null;
  private nextCard: Card | null = null;
  private nextFaceUp = false;
  private lastPrediction: Prediction | null = null;
  private lastOutcome: PredictionOutcome | null = null;
  private streak = 0;
  private bestStreak = 0;
  private successfulPredictions = 0;
  private trail: Card[] = [];
  private history: RoundHistoryItem[] = [];
  private note = "";
  private cardTransitionKey = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor(startBalance: number, rand: (n: number) => number = secureInt) {
    this.balance = round2(Math.max(0, startBalance));
    this.rand = rand;
    this.bestStreak = readStoredBestStreak();
    this.successfulPredictions = readStoredTotalWins();
    this.history = readStoredHistory();
    this.round = this.history.length > 0 ? this.history[0].round : 0;
    if (this.balance < this.bet && this.balance >= MIN_BET) {
      this.bet = Math.floor(this.balance / BET_STEP) * BET_STEP || MIN_BET;
    }
    this.snap = this.buildSnapshot();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): HiLoSnapshot => this.snap;
  getServerSnapshot = (): HiLoSnapshot => this.snap;

  setReduceMotion(reduce: boolean) {
    this.reduceMotion = reduce;
  }

  destroy() {
    this.clearTimers();
    this.listeners.clear();
    this.onEvent = undefined;
  }

  private clearTimers() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }

  private schedule(fn: () => void, ms: number) {
    const t = setTimeout(() => {
      this.timers = this.timers.filter((x) => x !== t);
      fn();
    }, ms);
    this.timers.push(t);
  }

  private buildSnapshot(): HiLoSnapshot {
    const stake = this.phase === "initial" || this.phase === "incorrect" || this.phase === "collected" ? this.bet : this.activeBet;
    const currentMultiplier = multiplierForStreak(this.streak);
    const nextMultiplier = multiplierForStreak(this.streak + 1);
    return {
      v: this.v,
      phase: this.phase,
      round: this.round,
      balance: this.balance,
      bet: this.bet,
      activeBet: this.activeBet,
      startingCard: this.startingCard,
      currentCard: this.currentCard,
      nextCard: this.nextCard,
      nextFaceUp: this.nextFaceUp,
      lastPrediction: this.lastPrediction,
      lastOutcome: this.lastOutcome,
      streak: this.streak,
      bestStreak: this.bestStreak,
      successfulPredictions: this.successfulPredictions,
      currentMultiplier,
      nextMultiplier,
      currentReward: this.streak > 0 ? round2(stake * currentMultiplier) : 0,
      potentialReward: round2(stake * nextMultiplier),
      deckRemaining: this.deck.length,
      trail: this.trail,
      history: this.history,
      note: this.note,
      cardTransitionKey: this.cardTransitionKey,
    };
  }

  private emitSnapshot() {
    this.v++;
    this.snap = this.buildSnapshot();
    this.listeners.forEach((l) => l());
  }

  private fire(event: HiLoEvent) {
    this.onEvent?.(event);
  }

  private persistStats() {
    try {
      localStorage.setItem(STORAGE_KEYS.bestStreak, String(this.bestStreak));
      localStorage.setItem(STORAGE_KEYS.totalWins, String(this.successfulPredictions));
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(this.history));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  /* ------------------------------ Bet Controls ------------------------------ */

  private canEditBet(): boolean {
    return this.phase === "initial" || this.phase === "incorrect" || this.phase === "collected";
  }

  setBet(amount: number): boolean {
    if (!this.canEditBet()) return false;
    const raw = Number.isFinite(amount) ? Math.round(amount) : MIN_BET;
    const maxAllowed = Math.max(MIN_BET, Math.min(MAX_BET, Math.floor(this.balance)));
    const clamped = Math.max(MIN_BET, Math.min(maxAllowed, raw));
    if (clamped !== this.bet) {
      this.bet = clamped;
      this.note = "";
      this.fire({ type: "betChange", bet: this.bet });
      this.emitSnapshot();
    } else if (this.note) {
      this.note = "";
      this.emitSnapshot();
    }
    return true;
  }

  adjustBet(delta: number): boolean {
    return this.setBet(this.bet + delta);
  }

  setMaxBet(): boolean {
    if (!this.canEditBet()) return false;
    const maxAllowed = Math.max(MIN_BET, Math.min(MAX_BET, Math.floor(this.balance)));
    return this.setBet(maxAllowed);
  }

  resetBalance(to: number): boolean {
    if (!this.canEditBet()) return false;
    this.balance = round2(Math.max(MIN_BET, to));
    this.bet = Math.min(DEFAULT_BET, Math.floor(this.balance));
    this.note = "Demo credits replenished.";
    this.emitSnapshot();
    return true;
  }

  /* ------------------------------ Round Lifecycle ------------------------------ */

  startRound(): boolean {
    if (!this.canEditBet()) return false;
    if (this.bet < MIN_BET || this.bet > MAX_BET) {
      this.note = `Bet must be between ${MIN_BET} and ${MAX_BET} demo credits.`;
      this.fire({ type: "error", message: this.note });
      this.emitSnapshot();
      return false;
    }
    if (this.bet > this.balance) {
      this.note = "Not enough demo credits for that bet.";
      this.fire({ type: "error", message: this.note });
      this.emitSnapshot();
      return false;
    }

    this.clearTimers();
    this.balance = round2(this.balance - this.bet);
    this.activeBet = this.bet;
    this.round += 1;
    this.deck = shuffleDeck(createDeck(), this.rand);
    const first = this.deck.pop()!;
    this.startingCard = first;
    this.currentCard = first;
    this.nextCard = null;
    this.nextFaceUp = false;
    this.lastPrediction = null;
    this.lastOutcome = null;
    this.streak = 0;
    this.trail = [first];
    this.note = "";
    this.cardTransitionKey += 1;
    this.phase = "active";

    this.fire({ type: "roundStart", round: this.round, card: first, bet: this.activeBet });
    this.emitSnapshot();
    return true;
  }

  predict(prediction: Prediction): boolean {
    if (this.phase !== "active" || !this.currentCard) return false;
    if (this.deck.length === 0) {
      this.collectReward();
      return false;
    }

    const drawn = this.deck.pop()!;
    const current = this.currentCard;
    const outcome = evaluatePrediction(current, drawn, prediction);

    this.phase = "revealing";
    this.nextCard = drawn;
    this.nextFaceUp = false;
    this.lastPrediction = prediction;
    this.lastOutcome = null;
    this.note = "";
    this.fire({ type: "revealStart", prediction });
    this.emitSnapshot();

    const anticipation = this.reduceMotion ? 30 : TIMING.anticipationMs;
    const flipDuration = this.reduceMotion ? 90 : TIMING.flipRevealMs;
    const holdDuration = outcome === "tie" ? (this.reduceMotion ? 350 : TIMING.tieHoldMs) : (this.reduceMotion ? 320 : TIMING.correctHoldMs);

    // Step 1: Flip the card face-up after a brief anticipation beat
    this.schedule(() => {
      if (this.phase !== "revealing" || !this.nextCard) return;
      this.nextFaceUp = true;
      this.emitSnapshot();

      // Step 2: Once flip lands, evaluate & display outcome
      this.schedule(() => {
        if (this.phase !== "revealing" || !this.nextCard || !this.currentCard) return;
        this.lastOutcome = outcome;

        if (outcome === "correct") {
          this.streak += 1;
          this.successfulPredictions += 1;
          if (this.streak > this.bestStreak) this.bestStreak = this.streak;
          this.phase = "correct";
          this.trail = [...this.trail, drawn];
          this.persistStats();
          this.fire({ type: "cardFlipped", prediction, outcome, nextCard: drawn, streak: this.streak });
          this.emitSnapshot();

          // If the deck is now empty (51 wins in a row!), settle automatically
          if (this.deck.length === 0) {
            this.schedule(() => this.settleGrandSweep(), holdDuration);
            return;
          }

          // Step 3: Promote revealed card to current card slot
          this.schedule(() => this.promoteRevealedCard(), holdDuration);
        } else if (outcome === "tie") {
          this.phase = "tie";
          this.trail = [...this.trail, drawn];
          this.fire({ type: "cardFlipped", prediction, outcome, nextCard: drawn, streak: this.streak });
          this.emitSnapshot();

          if (this.deck.length === 0) {
            this.schedule(() => {
              if (this.streak > 0) this.settleGrandSweep();
              else {
                // Refund stake if deck exhausted on a 0-streak tie (practically unreachable)
                this.balance = round2(this.balance + this.activeBet);
                this.phase = "collected";
                this.emitSnapshot();
              }
            }, holdDuration);
            return;
          }

          this.schedule(() => this.promoteRevealedCard(), holdDuration);
        } else {
          // Incorrect prediction -> Round Over
          this.phase = "incorrect";
          this.trail = [...this.trail, drawn];
          this.recordRoundHistory("lost", 0, 0, drawn);
          this.persistStats();
          this.fire({ type: "cardFlipped", prediction, outcome, nextCard: drawn, streak: this.streak });
          this.fire({
            type: "roundLost",
            round: this.round,
            streak: this.streak,
            bet: this.activeBet,
            currentCard: current,
            nextCard: drawn,
            prediction,
          });
          this.emitSnapshot();
        }
      }, flipDuration);
    }, anticipation);

    return true;
  }

  private promoteRevealedCard() {
    if ((this.phase !== "correct" && this.phase !== "tie") || !this.nextCard) return;
    const promoted = this.nextCard;
    this.currentCard = promoted;
    this.nextCard = null;
    this.nextFaceUp = false;
    this.lastPrediction = null;
    this.lastOutcome = null;
    this.cardTransitionKey += 1;
    this.phase = "active";
    this.fire({ type: "advanceCard", card: promoted });
    this.emitSnapshot();
  }

  private settleGrandSweep() {
    const mult = multiplierForStreak(this.streak);
    const payout = round2(this.activeBet * mult);
    this.balance = round2(this.balance + payout);
    this.phase = "collected";
    if (this.nextCard) {
      this.recordRoundHistory("won", mult, payout, this.nextCard);
    }
    this.persistStats();
    this.fire({
      type: "roundCollected",
      round: this.round,
      streak: this.streak,
      bet: this.activeBet,
      payout,
      multiplier: mult,
    });
    this.emitSnapshot();
  }

  collectReward(): boolean {
    if (this.phase !== "active" || this.streak < 1 || !this.currentCard) return false;
    const mult = multiplierForStreak(this.streak);
    const payout = round2(this.activeBet * mult);
    this.balance = round2(this.balance + payout);
    this.phase = "collected";
    this.lastPrediction = null;
    this.lastOutcome = null;
    this.recordRoundHistory("won", mult, payout, this.currentCard);
    this.persistStats();
    this.fire({
      type: "roundCollected",
      round: this.round,
      streak: this.streak,
      bet: this.activeBet,
      payout,
      multiplier: mult,
    });
    this.emitSnapshot();
    return true;
  }

  private recordRoundHistory(outcome: "won" | "lost", multiplier: number, payout: number, finalCard: Card) {
    if (!this.startingCard) return;
    const entry: RoundHistoryItem = {
      id: `${this.round}-${Date.now()}`,
      round: this.round,
      startingCard: this.startingCard,
      finalCard,
      bestStreak: this.streak,
      bet: this.activeBet,
      multiplier,
      payout,
      outcome,
      timestamp: Date.now(),
    };
    this.history = [entry, ...this.history].slice(0, 20);
  }
}
