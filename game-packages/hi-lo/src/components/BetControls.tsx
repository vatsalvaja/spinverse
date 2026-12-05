import { Coins, Minus, Play, Plus, RotateCw } from "lucide-react";
import { cn } from "@spinverse/game-sdk";
import { BET_STEP, MAX_BET, MIN_BET, QUICK_BETS, type HiLoSnapshot } from "../engine";

interface BetControlsProps {
  snap: HiLoSnapshot;
  onSetBet: (amount: number) => void;
  onAdjustBet: (delta: number) => void;
  onSetMax: () => void;
  onStartRound: () => void;
  onCollect: () => void;
}

export function BetControls({
  snap,
  onSetBet,
  onAdjustBet,
  onSetMax,
  onStartRound,
  onCollect,
}: BetControlsProps) {
  const canEdit = snap.phase === "initial" || snap.phase === "incorrect" || snap.phase === "collected";
  const isReplay = snap.phase === "incorrect" || snap.phase === "collected";
  const isActive = snap.phase === "active";
  const maxAllowed = Math.max(MIN_BET, Math.min(MAX_BET, Math.floor(snap.balance)));
  const insufficient = snap.balance < MIN_BET || snap.bet > snap.balance;

  const canCollect = isActive && snap.streak >= 1;

  return (
    <section className="hl-console-card p-3 sm:p-3.5" aria-label="Round stake and primary controls">
      <div className="flex flex-col-reverse gap-2.5 lg:flex-col">
        {/* Stake Stepper + Quick Chips */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-200/90">
              {canEdit ? "Your Stake" : "Active Stake"}
            </span>
            <span className="hl-num text-[10.5px] font-medium text-obsidian-300">
              Min {MIN_BET} · Max {MAX_BET.toLocaleString("en-US")}
            </span>
          </div>

          <div
            className={cn(
              "flex h-11 items-center justify-between rounded-xl bg-[#050812] px-1.5 ring-1 ring-gold-400/20 transition focus-within:ring-gold-400/70",
              !canEdit && "opacity-60",
            )}
          >
            <button
              type="button"
              disabled={!canEdit || snap.bet <= MIN_BET}
              onClick={() => onAdjustBet(-BET_STEP)}
              aria-label="Decrease bet"
              className="flex h-8 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-gold-200 transition hover:bg-white/[0.12] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5">
              <span className="hl-coin !h-3.5 !w-3.5" aria-hidden="true" />
              <input
                type="number"
                inputMode="numeric"
                min={MIN_BET}
                max={maxAllowed}
                step={BET_STEP}
                disabled={!canEdit}
                value={canEdit ? snap.bet : snap.activeBet}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) onSetBet(n);
                }}
                aria-label="Demo stake amount"
                className="hl-num w-24 bg-transparent text-center text-[17px] font-bold text-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={!canEdit || snap.bet >= maxAllowed}
              onClick={() => onAdjustBet(BET_STEP)}
              aria-label="Increase bet"
              className="flex h-8 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-gold-200 transition hover:bg-white/[0.12] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Casino Chip Presets */}
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:grid-cols-3">
            {QUICK_BETS.map((amount) => {
              const active = canEdit && snap.bet === amount;
              const disabled = !canEdit || amount > snap.balance;
              return (
                <button
                  key={amount}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onSetBet(amount)}
                  className="hl-chip w-full"
                >
                  {amount}
                </button>
              );
            })}
            <button
              type="button"
              disabled={!canEdit || snap.balance < MIN_BET}
              aria-pressed={canEdit && snap.bet === maxAllowed && maxAllowed > 500}
              onClick={onSetMax}
              className="hl-chip w-full text-gold-200"
            >
              MAX
            </button>
          </div>
        </div>

        {/* Single Authoritative Round / Collect Action */}
        <div>
          {canEdit ? (
            <button
              type="button"
              disabled={insufficient}
              onClick={onStartRound}
              className="hl-cta-gold w-full text-[13.5px]"
            >
              {isReplay ? <RotateCw className="h-4 w-4 shrink-0" /> : <Play className="h-4 w-4 shrink-0 fill-current" />}
              <span>{isReplay ? "PLAY AGAIN" : "START ROUND"}</span>
            </button>
          ) : canCollect ? (
            <button
              type="button"
              onClick={onCollect}
              className="hl-collect-btn w-full text-[13.5px]"
            >
              <Coins className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                COLLECT <span className="hl-num font-extrabold text-white">{snap.currentReward.toFixed(2)}</span>{" "}
                <span className="text-[11.5px] font-semibold text-emerald-200">({snap.currentMultiplier.toFixed(2)}×)</span>
              </span>
            </button>
          ) : (
            <div className="flex min-h-[42px] w-full items-center justify-center rounded-xl border border-gold-400/20 bg-black/30 px-3 text-center text-xs font-semibold text-obsidian-200">
              {snap.phase === "revealing"
                ? "Revealing next card…"
                : snap.phase === "correct" || snap.phase === "tie"
                  ? "Advancing to next card…"
                  : "Predict HIGHER or LOWER in the center"}
            </div>
          )}
        </div>
      </div>

      {snap.note && (
        <p className="mt-2 text-xs font-medium text-amber-300" role="status">
          {snap.note}
        </p>
      )}
    </section>
  );
}
