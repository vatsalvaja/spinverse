"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Info, Users } from "lucide-react";
import { Modal, cn, useGameHost, useReduceMotion } from "@spinverse/game-sdk";
import { APP_CSS } from "./appStyles";
import { SkyfallAudio } from "./audio";
import { BetPanel } from "./BetPanel";
import { SkyfallEngine } from "./engine";
import { Header } from "./Header";
import { HistoryStrip } from "./HistoryStrip";
import { Scene, type SceneHandle } from "./Scene";
import { Sidebar } from "./Sidebar";
import { SKYFALL_CSS } from "./styles";

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
type Toast = { id: number; text: string };

export function Skyfall() {
  const host = useGameHost();
  const calm = useReduceMotion();

  // the demo balance starts from the player's points and is never written back
  const startBalance = useRef(Math.max(500, host.player?.demoBalance ?? 5000));
  const engineRef = useRef<SkyfallEngine | null>(null);
  if (!engineRef.current) engineRef.current = new SkyfallEngine(startBalance.current);
  const engine = engineRef.current;
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getServerSnapshot);

  const audio = useRef<SkyfallAudio | null>(null);
  const scene = useRef<SceneHandle>(null);
  const [musicOn, setMusicOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [audioRunning, setAudioRunning] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [rules, setRules] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastId = useRef(0);

  /* ------------------------------ audio lifecycle ------------------------------ */
  useEffect(() => {
    const a = new SkyfallAudio();
    audio.current = a;
    try {
      if (localStorage.getItem("sv-sky-music") === "off") {
        a.musicOn = false;
        setMusicOn(false);
      }
      if (localStorage.getItem("sv-sky-sound") === "off") {
        a.soundOn = false;
        setSoundOn(false);
      }
    } catch {}
    a.onStateChange = () => setAudioRunning(a.running);
    // try to start straight away; browsers that block autoplay keep it suspended until the first gesture
    a.unlock();
    a.startMusic();
    setAudioRunning(a.running);
    const onVis = () => (document.hidden ? a.suspend() : a.resume());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      a.onStateChange = undefined;
      a.destroy();
      audio.current = null;
    };
  }, []);

  const wake = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    a.unlock();
    a.startMusic();
    setAudioRunning(a.running);
  }, []);

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    audio.current?.unlock();
    audio.current?.setMusic(next);
    try {
      localStorage.setItem("sv-sky-music", next ? "on" : "off");
    } catch {}
  };
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    audio.current?.unlock();
    audio.current?.setSound(next);
    if (next) audio.current?.click();
    try {
      localStorage.setItem("sv-sky-sound", next ? "on" : "off");
    } catch {}
  };

  /* ------------------------------ round events ------------------------------ */
  useEffect(() => {
    const pushToast = (text: string) => {
      const id = ++toastId.current;
      setToasts((t) => [...t.slice(-1), { id, text }]);
      timers.current.push(setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2400));
    };
    engine.onEvent = (e) => {
      const a = audio.current;
      switch (e.type) {
        case "countdown":
          a?.countdown(e.n);
          break;
        case "takeoff":
          a?.engineStart();
          setSummary(null);
          break;
        case "liftoff":
          a?.takeoff();
          a?.flightStart();
          a?.setMusicEnergy(0.85);
          break;
        case "cashout":
          a?.cashout(e.mult);
          scene.current?.cashBurst();
          pushToast(`${e.panel === 0 ? "Bet A" : "Bet B"}${e.auto ? " auto" : ""} cashed out at ${money(e.mult)}x  +${money(e.payout)}`);
          break;
        case "crash":
          a?.flightStop();
          a?.crash();
          a?.setMusicEnergy(0.2);
          break;
        case "results": {
          if (engine.hadBet) {
            a?.results(e.won);
            const sign = e.net > 0 ? `You won +${money(e.net)}` : e.net < 0 ? `You lost −${money(Math.abs(e.net))}` : "Break-even";
            setSummary(`Round ${engine.roundNumber} crashed at ${engine.crashPoint.toFixed(2)}x. ${sign} demo credits.`);
          } else setSummary(`Round ${engine.roundNumber} crashed at ${engine.crashPoint.toFixed(2)}x.`);
          break;
        }
        case "newround":
          a?.roundTransition();
          a?.setMusicEnergy(0.3);
          setSummary(null);
          break;
        case "bet":
          a?.bet();
          break;
        case "cancel":
          a?.cancel();
          break;
      }
    };
    return () => {
      engine.onEvent = undefined;
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [engine]);

  // flying ambience follows the live multiplier; the interval only exists while the aircraft is in the air
  useEffect(() => {
    if (snap.phase !== "flying") return;
    const id = setInterval(() => audio.current?.flightUpdate(engine.liveRaw), 60);
    return () => clearInterval(id);
  }, [snap.phase, engine]);

  const busy = snap.panels.some((p) => p.status === "armed" || p.status === "active");
  const canReset = !busy && snap.balance < Math.max(1, Math.min(snap.panels[0].stake, snap.panels[1].stake));

  return (
    <div className={cn("sf-root fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden pb-[env(safe-area-inset-bottom,0px)]")} onPointerDown={wake} onKeyDown={wake}>
      <style dangerouslySetInnerHTML={{ __html: APP_CSS + SKYFALL_CSS + ".sf-stage{position:absolute;inset:0}.sf-side{height:100%}" }} />
      <Header
        balance={snap.balance}
        favorite={host.favorite}
        musicOn={musicOn}
        soundOn={soundOn}
        audioRunning={audioRunning}
        onFavorite={() => host.toggleFavorite()}
        onRules={() => setRules(true)}
        onMusic={toggleMusic}
        onSound={toggleSound}
        onEnableAudio={wake}
        canReset={canReset}
        onReset={() => engine.resetBalance(startBalance.current)}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-2.5 md:grid md:grid-cols-[260px_minmax(0,1fr)] md:gap-3 md:p-3 lg:h-[calc(100dvh-56px)] lg:min-h-[620px] lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* players, bets, ratings: a fixed column on larger screens */}
        <div className="hidden min-h-0 md:block">
          <Sidebar snap={snap} userName={host.player?.name ?? "Player"} />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-2 md:gap-3">
          <HistoryStrip history={snap.history} />

          <div className="relative h-[clamp(230px,42vh,380px)] shrink-0 md:h-[clamp(260px,40dvh,420px)] lg:h-auto lg:min-h-[240px] lg:flex-1">
            <Scene ref={scene} engine={engine} snap={snap} calm={calm} summary={summary} />
            <div className="pointer-events-none absolute left-1/2 top-[6%] z-[5] flex -translate-x-1/2 flex-col items-center gap-2">
              <AnimatePresence>
                {toasts.map((t) => (
                  <motion.p key={t.id} initial={{ opacity: 0, y: -12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} className="sf-toast" style={{ position: "static", transform: "none" }}>
                    {t.text}
                  </motion.p>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-1 gap-2 min-[600px]:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 md:gap-3">
            <BetPanel engine={engine} snap={snap} id={0} mode="manual" title="Bet A · Manual" />
            <BetPanel engine={engine} snap={snap} id={1} mode="auto" title="Bet B · Auto" />
          </div>

          <p className="flex shrink-0 items-start gap-2 px-1 pb-1 text-[11.5px] leading-snug text-[#6f84a8]">
            <Info className="mt-px h-3.5 w-3.5 shrink-0" />
            Demo mode: free demo credits with no cash value. Rounds follow a scripted demo sequence and other players are simulated. Nothing here can be bought, withdrawn or exchanged. 18+.
          </p>
        </div>

        {/* the same sidebar, collapsed under the game on phones */}
        <div className="md:hidden">
          <button type="button" onClick={() => setSideOpen((o) => !o)} aria-expanded={sideOpen} className="sf-back w-full !justify-between !px-4" style={{ height: 46 }}>
            <span className="flex items-center gap-2"><Users className="h-4 w-4" /> Players, bets and ratings (demo)</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", sideOpen && "rotate-180")} />
          </button>
          {sideOpen && (
            <div className="mt-2 h-[62vh]">
              <Sidebar snap={snap} userName={host.player?.name ?? "Player"} />
            </div>
          )}
        </div>
      </div>

      <Modal
        open={rules}
        onClose={() => setRules(false)}
        title="How SKYFALL works"
        description="A crash-style flight game played with free demo credits."
        size="md"
        footer={
          <button type="button" className="sf-go !w-auto px-8" data-k="bet" onClick={() => setRules(false)}>
            GOT IT
          </button>
        }
      >
        <div className="space-y-4 text-[14px] leading-relaxed text-obsidian-100">
          <p>Each round begins with a short countdown before the aircraft takes off and climbs. As it flies, the multiplier rises from <b>1.00x</b> upward until the round crashes.</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Use <b>Bet A · Manual</b> and <b>Bet B · Auto</b> independently to place one or two demo bets per round.</li>
            <li>Press <b>Cash out</b> during flight before the crash to claim your stake multiplied by the current multiplier.</li>
            <li>On <b>Bet B · Auto</b>, enable <b>Auto cash out</b> to automatically collect when the multiplier reaches your target.</li>
            <li>You can place or cancel a bet during countdown, or queue one for the next round while a flight is underway.</li>
          </ul>
          <p className="rounded-xl bg-white/[0.05] p-3 text-[13px] text-obsidian-200">Demo credits are free, can’t be bought, withdrawn, transferred or exchanged, and have no cash value. Other players shown in the sidebar are simulated for demonstration.</p>
        </div>
      </Modal>
    </div>
  );
}
