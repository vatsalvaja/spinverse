import { ArrowRight, Flame, History } from "lucide-react";
import { cn } from "@spinverse/game-sdk";
import { rankLabel, type Card, type RoundHistoryItem } from "../engine";
import { suitColorHex } from "./cards/CardFace";
import { SuitIcon } from "./cards/SuitIcon";

function MiniIvoryCard({ card }: { card: Card }) {
  return (
    <span
      className="inline-flex h-7 min-w-[30px] items-center justify-center gap-0.5 rounded-md bg-gradient-to-b from-[#fffdf7] to-[#ece2cc] px-1.5 text-[11px] font-extrabold leading-none shadow-[0_2px_6px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(212,175,79,0.5)]"
      style={{ color: suitColorHex(card.suit) }}
    >
      <span className="hl-num">{rankLabel(card.rank)}</span>
      <SuitIcon suit={card.suit} className="h-2.5 w-2.5" />
    </span>
  );
}

interface HistoryPanelProps {
  history: RoundHistoryItem[];
  className?: string;
}

export function HistoryPanel({ history, className = "" }: HistoryPanelProps) {
  const wins = history.filter((h) => h.outcome === "won").length;

  return (
    <section
      className={cn("hl-console-card flex min-h-0 flex-col p-3 sm:p-3.5", className)}
      aria-label="Recent round history"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <History className="h-3.5 w-3.5 text-gold-300" />
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-200/90">
            Recent Rounds
          </h2>
        </div>
        {history.length > 0 ? (
          <span className="hl-num rounded-full bg-white/[0.05] px-2 py-0.5 text-[10.5px] font-semibold text-obsidian-200 ring-1 ring-white/10">
            {wins}/{history.length} Won
          </span>
        ) : (
          <span className="text-[10.5px] text-obsidian-400">Session ledger</span>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-gold-400/20 bg-black/20 px-4 py-5 text-center">
          <p className="text-xs font-semibold text-obsidian-200">No rounds played yet</p>
          <p className="mt-1 text-[11px] leading-relaxed text-obsidian-400">
            Each round&apos;s starting card, final card, streak, and demo result will appear here.
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5 max-h-[240px] lg:max-h-none">
          {history.map((item) => {
            const won = item.outcome === "won";
            return (
              <div
                key={item.id}
                className={cn(
                  "relative flex items-center justify-between gap-2 overflow-hidden rounded-xl border bg-black/35 px-2.5 py-2 pl-3.5 transition-colors hover:bg-white/[0.04]",
                  won ? "border-emerald-500/20" : "border-white/[0.07]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-1.5 left-1 w-1 rounded-full",
                    won ? "bg-emerald-400" : "bg-rose-500/80",
                  )}
                />

                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="hl-num w-5 shrink-0 text-[10px] font-bold text-obsidian-400">
                    #{item.round}
                  </span>
                  <div className="flex items-center gap-1">
                    <MiniIvoryCard card={item.startingCard} />
                    <ArrowRight className="h-3 w-3 shrink-0 text-gold-300/60" />
                    <MiniIvoryCard card={item.finalCard} />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                      item.bestStreak > 0
                        ? "bg-amber-500/10 text-amber-300 ring-1 ring-amber-400/25"
                        : "bg-white/[0.04] text-obsidian-400",
                    )}
                    title={`Streak ${item.bestStreak}`}
                  >
                    <Flame className="h-2.5 w-2.5" />
                    <span className="hl-num">{item.bestStreak}</span>
                  </span>

                  <span
                    className={cn(
                      "hl-num min-w-[60px] rounded-lg px-2 py-1 text-right text-[11px] font-bold",
                      won
                        ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35"
                        : "bg-rose-500/12 text-rose-300 ring-1 ring-rose-500/25",
                    )}
                  >
                    {won ? `+${item.payout.toFixed(2)}` : `−${item.bet.toFixed(0)}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Rank & Tie Rule Reminder */}
      <div className="mt-2.5 border-t border-white/[0.06] pt-2 text-center text-[10.5px] text-obsidian-300">
        <span>
          <b className="text-white">2</b> lowest → <b className="text-gold-200">A</b> highest · Equal rank ={" "}
          <b className="text-gold-200">PUSH</b>
        </span>
      </div>
    </section>
  );
}
