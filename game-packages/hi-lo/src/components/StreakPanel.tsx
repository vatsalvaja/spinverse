import { Award, Flame, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@spinverse/game-sdk";
import { MULTIPLIER_TABLE, type HiLoSnapshot } from "../engine";
import { AnimatedNumber } from "./AnimatedNumber";

interface StreakPanelProps {
  snap: HiLoSnapshot;
}

export function StreakPanel({ snap }: StreakPanelProps) {
  const isLost = snap.phase === "incorrect";
  const isCollected = snap.phase === "collected";
  const inRound =
    snap.phase === "active" ||
    snap.phase === "revealing" ||
    snap.phase === "correct" ||
    snap.phase === "tie";

  const startStep = Math.max(1, Math.min(snap.streak + 1, MULTIPLIER_TABLE.length - 4));
  const ladderSteps = Array.from({ length: 4 }, (_, idx) => {
    const s = startStep + idx;
    const mult =
      MULTIPLIER_TABLE[s] ??
      MULTIPLIER_TABLE[MULTIPLIER_TABLE.length - 1] + (s - (MULTIPLIER_TABLE.length - 1)) * 5;
    return { streak: s, mult };
  });

  return (
    <section className="hl-console-card flex flex-col gap-2.5 p-3 sm:p-3.5" aria-label="Multiplier and streak payout summary">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-gold-300" />
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-200/90">
            Multiplier &amp; Streak
          </h2>
        </div>

        {isLost ? (
          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-300 ring-1 ring-rose-500/35">
            Lost
          </span>
        ) : isCollected ? (
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/35">
            Collected
          </span>
        ) : inRound && snap.streak > 0 ? (
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/35">
            Can Collect
          </span>
        ) : (
          <span className="text-[10.5px] text-obsidian-300">
            Wins: <b className="hl-num text-white">{snap.successfulPredictions}</b>
          </span>
        )}
      </div>

      {/* 2x2 Summary Cards */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/[0.06] bg-black/30 px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10.5px] font-medium text-obsidian-300">
            <Flame className={cn("h-3 w-3", snap.streak > 0 ? "text-amber-400" : "text-obsidian-400")} />
            <span>Streak</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1">
            <AnimatedNumber
              value={snap.streak}
              decimals={0}
              className={cn(
                "hl-num text-lg font-bold leading-tight",
                isLost ? "text-rose-300" : snap.streak > 0 ? "text-emerald-300" : "text-white",
              )}
            />
            <span className="text-[10px] text-obsidian-400">wins</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-black/30 px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10.5px] font-medium text-obsidian-300">
            <Award className="h-3 w-3 text-gold-300" />
            <span>Best Streak</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1">
            <AnimatedNumber
              value={snap.bestStreak}
              decimals={0}
              className="hl-num text-lg font-bold leading-tight text-gold-200"
            />
            <span className="text-[10px] text-obsidian-400">best</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-black/30 px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10.5px] font-medium text-obsidian-300">
            <Sparkles className="h-3 w-3 text-gold-300" />
            <span>Multiplier</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={snap.currentMultiplier}
              decimals={2}
              suffix="×"
              className="hl-num text-lg font-bold leading-tight text-white"
            />
            <span className="hl-num text-[10.5px] font-semibold text-emerald-300/90">
              → {snap.nextMultiplier.toFixed(2)}×
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-gold-400/25 bg-gold-400/[0.08] px-2.5 py-2">
          <div className="text-[10.5px] font-medium text-gold-200/85">
            {snap.streak > 0 && inRound ? "Next Win Pays" : "Potential Win"}
          </div>
          <div className="mt-0.5">
            <AnimatedNumber
              value={snap.potentialReward}
              decimals={2}
              className="hl-num text-lg font-bold leading-tight text-gold-200"
            />
          </div>
          {snap.streak > 0 && inRound && (
            <div className="text-[10px] text-obsidian-200">
              Banked: <span className="hl-num font-bold text-emerald-300">{snap.currentReward.toFixed(2)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Multiplier Progression Ladder */}
      <div className="grid grid-cols-4 gap-1 border-t border-white/[0.06] pt-2">
        {ladderSteps.map((step) => {
          const reached = snap.streak >= step.streak;
          const isNext = snap.streak + 1 === step.streak;
          return (
            <div
              key={step.streak}
              className={cn(
                "flex flex-col items-center rounded-lg px-1 py-1 text-center transition-colors",
                reached
                  ? "bg-emerald-500/18 text-emerald-300 ring-1 ring-emerald-400/40"
                  : isNext
                    ? "bg-gold-400/18 text-gold-200 ring-1 ring-gold-400/45"
                    : "bg-white/[0.03] text-obsidian-400",
              )}
            >
              <span className="text-[9.5px] font-semibold opacity-75">#{step.streak}</span>
              <span className="hl-num text-[11px] font-bold">{step.mult.toFixed(2)}×</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
