import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, CheckCircle2, Equal, Layers, XCircle } from "lucide-react";
import { cn, useReduceMotion } from "@spinverse/game-sdk";
import {
  formatCardFull,
  formatCardShort,
  rankLabel,
  type Card,
  type HiLoSnapshot,
  type Prediction,
} from "../engine";
import { CardBack } from "./cards/CardBack";
import { CardFace, suitColorHex } from "./cards/CardFace";
import { CardPlaceholder } from "./cards/CardPlaceholder";
import { CardReveal } from "./cards/CardReveal";
import { SuitIcon } from "./cards/SuitIcon";

const INTRO_PREVIEW_CARD: Card = { id: "7H", rank: 7, suit: "H" };

interface ArenaProps {
  snap: HiLoSnapshot;
  onPredict: (prediction: Prediction) => void;
}

function getRangeInfo(card: Card | null, dir: Prediction): { shortRange: string; meaning: string } {
  if (!card) {
    return dir === "higher"
      ? { shortRange: "Higher rank", meaning: "Next card > current card" }
      : { shortRange: "Lower rank", meaning: "Next card < current card" };
  }
  const current = rankLabel(card.rank);
  if (dir === "higher") {
    if (card.rank === 14) return { shortRange: "None (A = Push)", meaning: `Only ${current} pushes` };
    if (card.rank === 13) return { shortRange: "A only", meaning: `Next card > ${current}` };
    return { shortRange: `${rankLabel(card.rank + 1)}–A`, meaning: `Next card > ${current}` };
  }
  if (card.rank === 2) return { shortRange: "None (2 = Push)", meaning: `Only ${current} pushes` };
  if (card.rank === 3) return { shortRange: "2 only", meaning: `Next card < ${current}` };
  return { shortRange: `2–${rankLabel(card.rank - 1)}`, meaning: `Next card < ${current}` };
}

export function Arena({ snap, onPredict }: ArenaProps) {
  const calm = useReduceMotion();
  const isInitial = snap.phase === "initial";
  const isActive = snap.phase === "active";
  const isRevealing = snap.phase === "revealing";
  const isCorrect = snap.phase === "correct";
  const isTie = snap.phase === "tie";
  const isLost = snap.phase === "incorrect";
  const isCollected = snap.phase === "collected";

  const anticipating = isRevealing && !snap.nextFaceUp;
  const activeCard = isInitial ? INTRO_PREVIEW_CARD : snap.currentCard;
  const currentRank = activeCard ? rankLabel(activeCard.rank) : "7";

  const higherInfo = getRangeInfo(snap.currentCard, "higher");
  const lowerInfo = getRangeInfo(snap.currentCard, "lower");
  const showChosenState = (isRevealing || isCorrect || isTie || isLost) && snap.lastPrediction !== null;

  return (
    <section
      className="hl-arena-felt flex min-h-0 flex-1 flex-col justify-between p-3 sm:p-5 lg:p-6"
      aria-label="Hi-Lo card prediction arena"
    >
      {/* Subtle luxury felt watermark */}
      <svg
        viewBox="0 0 800 460"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
      >
        <ellipse cx="400" cy="230" rx="345" ry="185" fill="none" stroke="#e2c47a" strokeWidth="1" strokeDasharray="4 6" />
        <ellipse cx="400" cy="230" rx="285" ry="148" fill="none" stroke="#e2c47a" strokeWidth="0.7" />
      </svg>

      {/* Top Instruction Headline & Outcome Banner + Shoe Count */}
      <div className="relative z-10 flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 text-center sm:pl-14">
          {isInitial && (
            <div>
              <h2 className="hl-display text-sm font-bold tracking-wide text-white sm:text-base lg:text-lg">
                Will the next card be{" "}
                <span className="text-emerald-300">HIGHER</span> or{" "}
                <span className="text-rose-300">LOWER</span>?
              </h2>
              <p className="mt-0.5 text-[11.5px] text-obsidian-200 sm:text-xs">
                Set your demo stake and press <b className="text-gold-200">Start Round</b> to deal your first card.
              </p>
            </div>
          )}

          {(isActive || isRevealing) && snap.currentCard && (
            <div>
              <h2 className="hl-display text-sm font-bold tracking-wide text-white sm:text-base lg:text-lg">
                Will the next card be{" "}
                <span className="text-emerald-300">HIGHER</span> or{" "}
                <span className="text-rose-300">LOWER</span> than{" "}
                <span className="inline-flex items-center rounded-md bg-gold-400/20 px-2 py-0.5 text-gold-200 ring-1 ring-gold-400/45">
                  {currentRank}
                </span>
                ?
              </h2>
              <p className="mt-0.5 text-[11.5px] text-obsidian-200 sm:text-xs">
                {isRevealing
                  ? `You predicted ${snap.lastPrediction === "higher" ? "HIGHER" : "LOWER"} — revealing next card…`
                  : `Equal rank (${currentRank}) is a Push and keeps your streak.`}
              </p>
            </div>
          )}

          {isCorrect && (
            <div
              className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-emerald-500/18 px-3.5 py-1.5 text-emerald-100 ring-1 ring-emerald-400/50"
              role="status"
              aria-live="polite"
            >
              <span className="rounded-md bg-emerald-500/30 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                WIN
              </span>
              <span className="text-xs font-semibold sm:text-[13px]">
                {snap.nextCard ? formatCardShort(snap.nextCard) : ""} beats {snap.currentCard ? formatCardShort(snap.currentCard) : ""} · Streak {snap.streak} ({snap.currentMultiplier.toFixed(2)}×)
              </span>
            </div>
          )}

          {isTie && (
            <div
              className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-gold-400/18 px-3.5 py-1.5 text-gold-100 ring-1 ring-gold-400/50"
              role="status"
              aria-live="polite"
            >
              <span className="rounded-md bg-gold-400/30 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-gold-100">
                PUSH
              </span>
              <span className="text-xs font-semibold sm:text-[13px]">
                Equal rank ({currentRank} = {currentRank}) · No win or loss · Streak {snap.streak} preserved
              </span>
            </div>
          )}

          {isLost && (
            <div
              className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-rose-500/18 px-3.5 py-1.5 text-rose-100 ring-1 ring-rose-400/50"
              role="status"
              aria-live="polite"
            >
              <span className="rounded-md bg-rose-500/30 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-200">
                LOSE
              </span>
              <span className="text-xs font-semibold sm:text-[13px]">
                Predicted {snap.lastPrediction === "higher" ? "HIGHER" : "LOWER"} than{" "}
                {snap.currentCard ? formatCardShort(snap.currentCard) : ""}, drew{" "}
                {snap.nextCard ? formatCardShort(snap.nextCard) : ""} · Press Play Again
              </span>
            </div>
          )}

          {isCollected && (
            <div
              className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-emerald-500/18 px-3.5 py-1.5 text-emerald-100 ring-1 ring-emerald-400/50"
              role="status"
              aria-live="polite"
            >
              <span className="rounded-md bg-emerald-500/30 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                WIN · COLLECTED
              </span>
              <span className="text-xs font-semibold sm:text-[13px]">
                Banked +{(snap.history[0]?.payout ?? 0).toFixed(2)} credits at {snap.currentMultiplier.toFixed(2)}× · Press Play Again
              </span>
            </div>
          )}
        </div>

        <div
          className="flex shrink-0 items-center gap-1 rounded-xl bg-[#060a16]/85 px-2.5 py-1.5 text-[11px] font-semibold text-obsidian-200 ring-1 ring-white/10"
          title="Cards remaining in current shuffled 52-card deck"
        >
          <Layers className="h-3.5 w-3.5 text-gold-300/80" />
          <span className="hl-num">{isInitial ? 52 : snap.deckRemaining}</span>
          <span className="hidden text-obsidian-400 sm:inline">/ 52</span>
        </div>
      </div>

      {/* Central Focal Stage: Large Current Card + VS / Outcome + Hidden Next Card */}
      <div className="hl-card-stage relative z-10 my-2 flex flex-1 flex-col items-center justify-center sm:my-3">
        <div className="flex w-full items-center justify-center gap-3 sm:gap-7 md:gap-10">
          {/* CURRENT CARD */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-200 sm:text-[11px]">
              {isInitial ? "Sample Card" : "Current Card"}
            </span>

            <div className="hl-card-pedestal hl-card-pedestal-primary">
              <div className="hl-card-slot">
                {isInitial ? (
                  <div className="relative h-full w-full">
                    <div className="h-full w-full opacity-75">
                      <CardFace card={INTRO_PREVIEW_CARD} />
                    </div>
                    <div className="absolute inset-x-0 bottom-2.5 flex justify-center">
                      <span className="rounded-full bg-[#060a16]/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-200 ring-1 ring-gold-400/45 shadow-lg">
                        Example: 7♥
                      </span>
                    </div>
                  </div>
                ) : snap.currentCard ? (
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={`${snap.round}-${snap.cardTransitionKey}-${snap.currentCard.id}`}
                      initial={calm ? { opacity: 1 } : { opacity: 0.4, x: 34, scale: 0.94 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={calm ? { opacity: 0 } : { opacity: 0, x: -24, scale: 0.94 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full"
                    >
                      <div
                        className={cn(
                          "h-full w-full rounded-[14px] shadow-[0_24px_46px_-12px_rgba(0,0,0,0.92)]",
                          isCorrect && "hl-card-outcome-correct",
                          isTie && "hl-card-outcome-tie",
                        )}
                      >
                        <CardFace card={snap.currentCard} />
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <CardPlaceholder label="Current" />
                )}
              </div>
            </div>

            <span className="text-[11px] font-semibold text-obsidian-200">
              {isInitial ? "7 of Hearts (Sample)" : snap.currentCard ? formatCardFull(snap.currentCard) : "—"}
            </span>
          </div>

          {/* CENTER MEDALLION / OUTCOME HUB */}
          <div className="flex w-14 shrink-0 flex-col items-center justify-center gap-1.5 pb-5 text-center sm:w-20">
            <AnimatePresence mode="wait">
              {isCorrect && (
                <motion.div
                  key="outcome-correct"
                  initial={calm ? { opacity: 1 } : { opacity: 0, scale: 0.78, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400/70 shadow-[0_0_26px_rgba(16,185,129,0.5)] sm:h-14 sm:w-14">
                    <CheckCircle2 className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-400/50">
                    WIN
                  </span>
                </motion.div>
              )}

              {isTie && (
                <motion.div
                  key="outcome-tie"
                  initial={calm ? { opacity: 1 } : { opacity: 0, scale: 0.78 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-400/20 text-gold-200 ring-2 ring-gold-400/70 shadow-[0_0_24px_rgba(226,196,122,0.45)] sm:h-14 sm:w-14">
                    <Equal className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <span className="rounded-full bg-gold-400/25 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-gold-100 ring-1 ring-gold-400/50">
                    PUSH
                  </span>
                </motion.div>
              )}

              {isLost && (
                <motion.div
                  key="outcome-lost"
                  initial={calm ? { opacity: 1 } : { opacity: 0, scale: 0.84 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-300 ring-2 ring-rose-400/70 shadow-[0_0_24px_rgba(225,29,72,0.5)] sm:h-14 sm:w-14">
                    <XCircle className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <span className="rounded-full bg-rose-500/25 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-200 ring-1 ring-rose-400/50">
                    LOSE
                  </span>
                </motion.div>
              )}

              {isRevealing && snap.lastPrediction && (
                <motion.div
                  key="revealing"
                  initial={calm ? { opacity: 1 } : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-full ring-2 sm:h-14 sm:w-14",
                      snap.lastPrediction === "higher"
                        ? "bg-emerald-500/20 text-emerald-300 ring-emerald-400/70"
                        : "bg-rose-500/20 text-rose-300 ring-rose-400/70",
                    )}
                  >
                    {snap.lastPrediction === "higher" ? (
                      <ArrowUp className="h-6 w-6 sm:h-7 sm:w-7" />
                    ) : (
                      <ArrowDown className="h-6 w-6 sm:h-7 sm:w-7" />
                    )}
                  </div>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-widest text-gold-200">
                    {snap.lastPrediction}
                  </span>
                </motion.div>
              )}

              {(isInitial || isActive || isCollected) && (
                <motion.div
                  key="idle-vs"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/45 bg-gradient-to-b from-[#151e38] to-[#080c18] text-gold-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_22px_rgba(0,0,0,0.75)] sm:h-12 sm:w-12">
                    <span className="hl-serif text-base italic">vs</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* NEXT CARD (HIDDEN UNTIL PREDICTED) */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-obsidian-200 sm:text-[11px]">
              Next Card
            </span>

            <div className="hl-card-pedestal">
              {isInitial ? (
                <div className="hl-card-slot">
                  <CardPlaceholder label="52 Shoe" sublabel="Hidden Deck" showDeckStack />
                </div>
              ) : isCollected ? (
                <div className="hl-card-slot">
                  <div className="relative h-full w-full">
                    <CardBack className="opacity-65" />
                    <div className="absolute inset-0 flex items-center justify-center p-2">
                      <span className="rounded-full bg-emerald-500/25 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-100 ring-1 ring-emerald-400/60 backdrop-blur-sm">
                        Banked
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <CardReveal
                  key={`next-${snap.round}-${snap.cardTransitionKey}`}
                  card={snap.nextCard}
                  faceUp={snap.nextFaceUp}
                  anticipating={anticipating}
                  outcome={snap.lastOutcome}
                  slotLabel="Next card"
                  showShoeStack={!isLost}
                />
              )}
            </div>

            <span className="text-[11px] font-medium text-obsidian-300">
              {isInitial
                ? "Hidden until dealt"
                : snap.nextFaceUp && snap.nextCard
                  ? formatCardFull(snap.nextCard)
                  : "Face down"}
            </span>
          </div>
        </div>
      </div>

      {/* Prediction Controls: Clear Meaning + Dynamic Winning Ranges + Drawn Trail */}
      <div className="relative z-10 flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          <button
            type="button"
            disabled={!isActive}
            data-chosen={showChosenState && snap.lastPrediction === "higher" ? "true" : undefined}
            data-unchosen={showChosenState && snap.lastPrediction === "lower" ? "true" : undefined}
            onClick={() => onPredict("higher")}
            className="hl-pred-btn hl-pred-higher"
          >
            <div className="flex min-w-0 flex-col items-start text-left">
              <div className="flex items-center gap-2">
                <span className="hl-display text-sm font-extrabold tracking-wider sm:text-base">HIGHER</span>
                <kbd className="hidden rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200/85 ring-1 ring-white/15 lg:inline-block">
                  ↑
                </kbd>
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-emerald-100/90">
                {higherInfo.meaning}
              </span>
              <span className="mt-1 inline-flex rounded-md bg-black/30 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-200 ring-1 ring-emerald-300/30">
                HIGHER: {higherInfo.shortRange}
              </span>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/25 ring-1 ring-emerald-300/40 sm:h-11 sm:w-11">
              <ArrowUp className="h-5 w-5 text-emerald-200 sm:h-6 sm:w-6" />
            </span>
          </button>

          <button
            type="button"
            disabled={!isActive}
            data-chosen={showChosenState && snap.lastPrediction === "lower" ? "true" : undefined}
            data-unchosen={showChosenState && snap.lastPrediction === "higher" ? "true" : undefined}
            onClick={() => onPredict("lower")}
            className="hl-pred-btn hl-pred-lower"
          >
            <div className="flex min-w-0 flex-col items-start text-left">
              <div className="flex items-center gap-2">
                <span className="hl-display text-sm font-extrabold tracking-wider sm:text-base">LOWER</span>
                <kbd className="hidden rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200/85 ring-1 ring-white/15 lg:inline-block">
                  ↓
                </kbd>
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-rose-100/90">
                {lowerInfo.meaning}
              </span>
              <span className="mt-1 inline-flex rounded-md bg-black/30 px-1.5 py-0.5 text-[10.5px] font-bold text-rose-200 ring-1 ring-rose-300/30">
                LOWER: {lowerInfo.shortRange}
              </span>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/25 ring-1 ring-rose-300/40 sm:h-11 sm:w-11">
              <ArrowDown className="h-5 w-5 text-rose-200 sm:h-6 sm:w-6" />
            </span>
          </button>
        </div>

        {/* Dynamic summary bar explaining active ranges + push rule at a glance */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#060a16]/75 px-3 py-1.5 text-[11px] text-obsidian-200 ring-1 ring-white/[0.07]">
          {snap.currentCard ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-medium">
              <span>
                <b className="text-emerald-300">HIGHER:</b> {higherInfo.shortRange}
              </span>
              <span className="text-obsidian-500">|</span>
              <span>
                <b className="text-rose-300">LOWER:</b> {lowerInfo.shortRange}
              </span>
              <span className="text-obsidian-500">|</span>
              <span>
                <b className="text-gold-200">{currentRank} = PUSH</b> <span className="text-obsidian-300">(Tie)</span>
              </span>
            </div>
          ) : (
            <span>
              Rank order: <b className="text-white">2</b> (lowest) → <b className="text-gold-200">A</b> (highest) · Equal rank = <b className="text-gold-200">PUSH</b>
            </span>
          )}

          {snap.trail.length > 0 && (
            <div className="flex items-center gap-1 overflow-x-auto" aria-label="Cards drawn this round">
              <span className="mr-0.5 text-[10px] font-semibold uppercase tracking-wider text-obsidian-400">
                Drawn:
              </span>
              {snap.trail.slice(-8).map((c, idx, arr) => (
                <span
                  key={`${c.id}-${idx}`}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-0.5 rounded bg-[#faf5e8] px-1.5 py-0.5 text-[10.5px] font-bold shadow-sm",
                    idx === arr.length - 1 && "ring-2 ring-gold-400",
                  )}
                  style={{ color: suitColorHex(c.suit) }}
                >
                  <span className="hl-num">{rankLabel(c.rank)}</span>
                  <SuitIcon suit={c.suit} className="h-2.5 w-2.5" />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
