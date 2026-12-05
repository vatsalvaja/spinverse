import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { cn, useGameHost, useReduceMotion } from "@spinverse/game-sdk";
import { HiLoAudio } from "./audio";
import { Arena } from "./components/Arena";
import { BetControls } from "./components/BetControls";
import { Header } from "./components/Header";
import { HistoryPanel } from "./components/HistoryPanel";
import { HowToPlayModal } from "./components/HowToPlayModal";
import { StreakPanel } from "./components/StreakPanel";
import { HiLoEngine, MIN_BET, type Prediction } from "./engine";
import { HILO_CSS } from "./styles";

const AUDIO_STORAGE = {
  music: "sv-hilo-music",
  sound: "sv-hilo-sound",
} as const;

export function HiLoGame() {
  const host = useGameHost();
  const calm = useReduceMotion();

  const startBalance = useRef(Math.max(500, host.player?.demoBalance ?? 5000));
  const engineRef = useRef<HiLoEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new HiLoEngine(startBalance.current);
  }
  const engine = engineRef.current;
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getServerSnapshot);

  const audioRef = useRef<HiLoAudio | null>(null);
  const [musicOn, setMusicOn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => {
    engine.setReduceMotion(calm);
  }, [engine, calm]);

  useEffect(() => {
    const audio = new HiLoAudio();
    audioRef.current = audio;

    try {
      const savedSound = localStorage.getItem(AUDIO_STORAGE.sound);
      if (savedSound === "off") {
        audio.soundOn = false;
        setSoundOn(false);
      }
      const savedMusic = localStorage.getItem(AUDIO_STORAGE.music);
      if (savedMusic === "on") {
        audio.musicOn = true;
        setMusicOn(true);
      }
    } catch {
      // Ignore storage errors
    }

    const onVisibility = () => {
      if (document.hidden) audio.suspend();
      else audio.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio.destroy();
      audioRef.current = null;
      engine.destroy();
    };
  }, [engine]);

  useEffect(() => {
    engine.onEvent = (ev) => {
      const audio = audioRef.current;
      switch (ev.type) {
        case "roundStart":
          audio?.cardDeal();
          host.emit("hilo:round_start", { round: ev.round, bet: ev.bet });
          break;
        case "revealStart":
          audio?.cardFlip();
          break;
        case "cardFlipped":
          if (ev.outcome === "correct") audio?.correct(ev.streak);
          else if (ev.outcome === "tie") audio?.tie();
          else audio?.incorrect();
          break;
        case "advanceCard":
          audio?.cardDeal();
          break;
        case "roundCollected":
          audio?.collect();
          host.emit("hilo:round_end", {
            round: ev.round,
            won: true,
            streak: ev.streak,
            bet: ev.bet,
            payout: ev.payout,
          });
          break;
        case "roundLost":
          host.emit("hilo:round_end", {
            round: ev.round,
            won: false,
            streak: ev.streak,
            bet: ev.bet,
            payout: 0,
          });
          break;
        case "betChange":
          audio?.chip();
          break;
      }
    };
    return () => {
      engine.onEvent = undefined;
    };
  }, [engine, host]);

  const wakeAudio = useCallback(() => {
    audioRef.current?.unlock();
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = !soundOn;
    setSoundOn(next);
    const a = audioRef.current;
    if (a) {
      a.setSound(next);
      if (next) a.click();
    }
    try {
      localStorage.setItem(AUDIO_STORAGE.sound, next ? "on" : "off");
    } catch {}
  }, [soundOn]);

  const handleToggleMusic = useCallback(() => {
    const next = !musicOn;
    setMusicOn(next);
    const a = audioRef.current;
    if (a) {
      a.setMusic(next);
    }
    try {
      localStorage.setItem(AUDIO_STORAGE.music, next ? "on" : "off");
    } catch {}
  }, [musicOn]);

  const handlePredict = useCallback(
    (prediction: Prediction) => {
      wakeAudio();
      engine.predict(prediction);
    },
    [engine, wakeAudio],
  );

  const handleStartRound = useCallback(() => {
    wakeAudio();
    engine.startRound();
  }, [engine, wakeAudio]);

  const handleCollect = useCallback(() => {
    wakeAudio();
    engine.collectReward();
  }, [engine, wakeAudio]);

  const handleSetBet = useCallback(
    (amount: number) => {
      wakeAudio();
      engine.setBet(amount);
    },
    [engine, wakeAudio],
  );

  const handleAdjustBet = useCallback(
    (delta: number) => {
      wakeAudio();
      engine.adjustBet(delta);
    },
    [engine, wakeAudio],
  );

  const handleSetMax = useCallback(() => {
    wakeAudio();
    engine.setMaxBet();
  }, [engine, wakeAudio]);

  const handleResetBalance = useCallback(() => {
    wakeAudio();
    engine.resetBalance(startBalance.current);
  }, [engine, wakeAudio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rulesOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;

      if (snap.phase === "active") {
        if (e.key === "ArrowUp" || e.key === "h" || e.key === "H") {
          e.preventDefault();
          handlePredict("higher");
        } else if (e.key === "ArrowDown" || e.key === "l" || e.key === "L") {
          e.preventDefault();
          handlePredict("lower");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rulesOpen, snap.phase, handlePredict]);

  const isIdle = snap.phase === "initial" || snap.phase === "incorrect" || snap.phase === "collected";
  const canReset = isIdle && snap.balance < MIN_BET;

  return (
    <div
      className="hl-root fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden lg:h-[100dvh] lg:overflow-hidden"
      onPointerDown={wakeAudio}
    >
      <style dangerouslySetInnerHTML={{ __html: HILO_CSS }} />

      <Header
        balance={snap.balance}
        favorite={host.favorite}
        musicOn={musicOn}
        soundOn={soundOn}
        canReset={canReset}
        onFavorite={() => {
          wakeAudio();
          host.toggleFavorite();
        }}
        onToggleMusic={handleToggleMusic}
        onToggleSound={handleToggleSound}
        onOpenRules={() => {
          wakeAudio();
          audioRef.current?.click();
          setRulesOpen(true);
        }}
        onResetBalance={handleResetBalance}
      />

      {/* 3-Column Casino Layout on Desktop (Left: Stake & Payouts | Center: Cards & Prediction | Right: Recent Rounds) */}
      <main className="mx-auto grid w-full max-w-[1460px] flex-1 grid-cols-1 gap-2.5 px-2.5 py-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:gap-3 sm:px-4 sm:py-3 md:grid-cols-2 lg:min-h-0 lg:grid-cols-[276px_minmax(0,1fr)_284px] lg:pb-3 xl:grid-cols-[300px_minmax(0,1fr)_308px]">
        {/* CENTER STAGE (First on mobile & tablet; Center column on desktop) */}
        <div className="order-1 flex min-h-0 min-w-0 flex-col md:col-span-2 lg:order-2 lg:col-span-1">
          <Arena snap={snap} onPredict={handlePredict} />
        </div>

        {/* LEFT PANEL: Stake Controls, Start/Collect Action & Multiplier Progression */}
        <aside
          className="order-2 flex min-h-0 flex-col gap-2.5 lg:order-1 lg:overflow-y-auto"
          aria-label="Stake and streak payouts"
        >
          <BetControls
            snap={snap}
            onSetBet={handleSetBet}
            onAdjustBet={handleAdjustBet}
            onSetMax={handleSetMax}
            onStartRound={handleStartRound}
            onCollect={handleCollect}
          />
          <StreakPanel snap={snap} />
        </aside>

        {/* RIGHT PANEL: Separate Recent Rounds & Session Ledger */}
        <aside
          className="order-3 flex min-h-[160px] flex-col lg:order-3 lg:min-h-0"
          aria-label="Recent rounds history"
        >
          <HistoryPanel history={snap.history} className="h-full" />
        </aside>

        {/* Mobile-only footer bar */}
        <div className="order-4 flex items-center justify-between gap-2 px-1 text-[11px] text-obsidian-400 md:col-span-2 lg:hidden">
          <span>Demo credits only · 52-card deck · Ace high</span>
          <button
            type="button"
            onClick={() => {
              wakeAudio();
              host.toggleFavorite();
            }}
            aria-pressed={host.favorite}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-obsidian-200 sm:hidden"
          >
            <Heart className={cn("h-3 w-3", host.favorite && "fill-rose-400 text-rose-400")} />
            <span>{host.favorite ? "Favorited" : "Favorite"}</span>
          </button>
        </div>
      </main>

      <HowToPlayModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
