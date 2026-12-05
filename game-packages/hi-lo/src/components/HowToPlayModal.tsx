import { Modal } from "@spinverse/game-sdk";
import { MULTIPLIER_TABLE, rankLabel } from "../engine";
import { SuitIcon } from "./cards/SuitIcon";

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

const RANK_ORDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="How to Play HI-LO"
      description="Predict the next card, build streaks, and climb demo multipliers."
      size="lg"
      footer={
        <button type="button" onClick={onClose} className="hl-cta-gold !min-h-[42px] px-7 text-sm">
          GOT IT
        </button>
      }
    >
      <div className="space-y-5 text-[13.5px] leading-relaxed text-obsidian-100">
        {/* 1. Core flow */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold-300">
            The Objective
          </h3>
          <p>
            HI-LO is a classic card prediction game played with a standard <b>52-card deck</b> (no jokers), shuffled fresh without replacement at the start of every round.
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-obsidian-200">
            <li>Choose your demo bet amount and press <b>START ROUND</b> to deal your opening face-up card.</li>
            <li>Predict whether the next card will be <b className="text-emerald-300">HIGHER</b> or <b className="text-rose-300">LOWER</b> in rank.</li>
            <li>Each correct prediction extends your streak and increases your multiplier.</li>
            <li>After 1 or more correct predictions, you may press <b>COLLECT</b> at any time to bank your current reward, or keep predicting for a higher multiplier.</li>
            <li>An incorrect prediction ends the round immediately and forfeits the round&apos;s demo bet.</li>
          </ol>
        </section>

        {/* 2. Card ranking order */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold-300">
            Card Ranking Order (Ace is Highest)
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.08] bg-black/30 p-3">
            {RANK_ORDER.map((r, idx) => (
              <div key={r} className="flex items-center gap-1.5">
                <span className="hl-num inline-flex h-7 min-w-[28px] items-center justify-center rounded-md bg-[#faf5e8] px-1.5 text-xs font-bold text-[#121726] shadow-sm">
                  {rankLabel(r)}
                </span>
                {idx < RANK_ORDER.length - 1 && <span className="text-[11px] text-obsidian-400">&lt;</span>}
              </div>
            ))}
          </div>
          <p className="text-xs text-obsidian-300">
            Suits (Spades, Hearts, Diamonds, Clubs) have equal weight and do not affect rank comparisons.
          </p>
        </section>

        {/* 3. Equal rank / tie rule */}
        <section className="rounded-xl border border-gold-400/30 bg-gold-400/[0.07] p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold-200">
                Equal Rank / Tie Rule (PUSH)
              </h3>
              <p className="text-[13px] text-obsidian-100">
                If the revealed card has the <b>exact same rank</b> as the current card, it is treated as a <b>PUSH</b>. No win or loss is recorded for that prediction, your <b>current streak is preserved</b>, and the revealed card becomes your new current card.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#faf5e8] px-2.5 py-1.5 text-sm font-bold text-[#b91c2c] shadow">
                <span className="hl-num">7</span>
                <SuitIcon suit="H" className="h-3.5 w-3.5" />
              </span>
              <span className="hl-num text-xs font-bold text-gold-200">=</span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#faf5e8] px-2.5 py-1.5 text-sm font-bold text-[#111625] shadow">
                <span className="hl-num">7</span>
                <SuitIcon suit="C" className="h-3.5 w-3.5" />
              </span>
              <span className="rounded-full bg-gold-400/20 px-2.5 py-0.5 text-[11px] font-bold uppercase text-gold-200 ring-1 ring-gold-400/40">
                PUSH
              </span>
            </div>
          </div>
        </section>

        {/* 4. Demo Multiplier Table */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold-300">
            Demo Multiplier Progression
          </h3>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {MULTIPLIER_TABLE.slice(1).map((mult, idx) => (
              <div
                key={idx + 1}
                className="flex flex-col items-center rounded-lg border border-white/[0.07] bg-white/[0.03] px-1.5 py-2 text-center"
              >
                <span className="text-[10px] font-medium text-obsidian-300">Streak {idx + 1}</span>
                <span className="hl-num mt-0.5 text-xs font-bold text-gold-200">{mult.toFixed(2)}×</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-obsidian-300">
            Beyond Streak 10, each consecutive correct prediction adds <b>+5.00×</b>. This is a transparent frontend demo progression table, not a real-money or certified RTP payout model.
          </p>
        </section>

        {/* Demo credits disclaimer */}
        <p className="rounded-xl bg-white/[0.05] p-3 text-xs text-obsidian-200">
          Demo credits are free virtual points with no cash value. Nothing here can be bought, withdrawn, transferred, or exchanged.
        </p>
      </div>
    </Modal>
  );
}
