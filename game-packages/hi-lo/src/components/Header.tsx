import { ArrowLeft, BookOpen, Heart, Music, Music2, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { AccountMenu, LobbyLink, cn } from "@spinverse/game-sdk";
import { AnimatedNumber } from "./AnimatedNumber";

function HiLoEmblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hl-logo-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff3cc" />
          <stop offset="55%" stopColor="#e2c47a" />
          <stop offset="100%" stopColor="#9c7221" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#091124" stroke="url(#hl-logo-gold)" strokeWidth="1.5" />
      <path d="M20 8 L28 17 H12 Z" fill="#34d399" />
      <rect x="11" y="19" width="18" height="2" rx="1" fill="url(#hl-logo-gold)" />
      <path d="M20 32 L28 23 H12 Z" fill="#fb7185" />
    </svg>
  );
}

interface HeaderProps {
  balance: number;
  favorite: boolean;
  musicOn: boolean;
  soundOn: boolean;
  canReset: boolean;
  onFavorite: () => void;
  onToggleMusic: () => void;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onResetBalance: () => void;
}

export function Header({
  balance,
  favorite,
  musicOn,
  soundOn,
  canReset,
  onFavorite,
  onToggleMusic,
  onToggleSound,
  onOpenRules,
  onResetBalance,
}: HeaderProps) {
  return (
    <header className="hl-header">
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <LobbyLink className="hl-btn-ghost shrink-0" aria-label="Back to lobby">
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">Back to Lobby</span>
        </LobbyLink>

        <div className="flex min-w-0 items-center gap-2">
          <HiLoEmblem className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="hl-display truncate text-[14px] font-bold tracking-[0.18em] text-white sm:text-[16px]">
              HI-LO
            </h1>
            <span className="hidden rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-200 ring-1 ring-gold-400/35 sm:inline-flex">
              Demo
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {canReset && (
          <button
            type="button"
            onClick={onResetBalance}
            className="hl-btn-ghost !px-2.5 text-gold-200"
            title="Replenish demo credits"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}

        <div className="hl-balance-pill" aria-label={`Demo balance ${balance.toFixed(2)}`}>
          <span className="hl-coin" aria-hidden="true" />
          <AnimatedNumber value={balance} decimals={2} className="hl-num text-[12.5px] font-bold text-gold-100 sm:text-[13.5px]" />
        </div>

        <button
          type="button"
          className="hl-icon-btn hidden sm:inline-flex"
          aria-pressed={favorite}
          aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
          title={favorite ? "Favorited" : "Favorite"}
          onClick={onFavorite}
        >
          <Heart className={cn("h-4 w-4", favorite && "fill-rose-400 text-rose-400")} />
        </button>

        <button
          type="button"
          className="hl-icon-btn"
          aria-pressed={soundOn}
          aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
          title={soundOn ? "Sound On" : "Sound Off"}
          onClick={onToggleSound}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <button
          type="button"
          className="hl-icon-btn"
          aria-pressed={musicOn}
          aria-label={musicOn ? "Mute background music" : "Enable background music"}
          title={musicOn ? "Music On" : "Music Off"}
          onClick={onToggleMusic}
        >
          {musicOn ? <Music2 className="h-4 w-4" /> : <Music className="h-4 w-4" />}
        </button>

        <button
          type="button"
          className="hl-btn-ghost !px-2.5 sm:!px-3"
          aria-label="How to Play"
          aria-haspopup="dialog"
          onClick={onOpenRules}
        >
          <BookOpen className="h-4 w-4 shrink-0 text-gold-300" />
          <span className="hidden md:inline">How to Play</span>
        </button>

        <AccountMenu />
      </div>
    </header>
  );
}
