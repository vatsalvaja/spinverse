export const HILO_CSS = `
.hl-root {
  --hl-bg: #040710;
  --hl-surface: #0a1020;
  --hl-surface-2: #0f172c;
  --hl-gold: #e2c47a;
  --hl-gold-bright: #fff2c6;
  --hl-emerald: #10b981;
  --hl-emerald-bright: #34d399;
  --hl-crimson: #e11d48;
  --hl-crimson-bright: #fb7185;
  --lx-gold: #e2c47a;

  background:
    radial-gradient(1100px 600px at 50% -10%, rgba(226, 196, 122, 0.12), transparent 62%),
    radial-gradient(820px 560px at 14% 48%, rgba(16, 185, 129, 0.05), transparent 62%),
    radial-gradient(820px 560px at 86% 48%, rgba(225, 29, 72, 0.05), transparent 62%),
    linear-gradient(180deg, #050812 0%, #03050c 100%);
  color: #edf1fa;
  font-family: var(--font-body), system-ui, sans-serif;
}

.hl-root * {
  scrollbar-width: thin;
  scrollbar-color: rgba(226, 196, 122, 0.24) transparent;
}

.hl-num {
  font-family: var(--font-num), ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
}

.hl-display {
  font-family: var(--font-display), system-ui, sans-serif;
}

.hl-serif {
  font-family: var(--font-serif), Georgia, serif;
}

/* ---------------- Header ---------------- */
.hl-header {
  position: relative;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 52px;
  flex-shrink: 0;
  padding: env(safe-area-inset-top, 0px) max(14px, env(safe-area-inset-right, 0px)) 0 max(14px, env(safe-area-inset-left, 0px));
  background: linear-gradient(180deg, rgba(6, 10, 22, 0.96) 0%, rgba(5, 8, 17, 0.88) 100%);
  border-bottom: 1px solid rgba(226, 196, 122, 0.14);
  box-shadow: 0 8px 30px -16px rgba(0, 0, 0, 0.9);
}

.hl-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 600;
  color: #dce3f3;
  background: linear-gradient(180deg, rgba(20, 29, 54, 0.85), rgba(11, 16, 32, 0.92));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), inset 0 0 0 1px rgba(255, 255, 255, 0.09);
  transition: color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease, transform 0.12s ease;
}

.hl-btn-ghost:hover {
  color: #fff;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), inset 0 0 0 1px rgba(226, 196, 122, 0.45);
}

.hl-btn-ghost:active {
  transform: scale(0.96);
}

.hl-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  color: #e2c47a;
  background: linear-gradient(180deg, rgba(20, 29, 54, 0.85), rgba(11, 16, 32, 0.92));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), inset 0 0 0 1px rgba(255, 255, 255, 0.09);
  transition: color 0.15s ease, box-shadow 0.15s ease, transform 0.12s ease;
}

.hl-icon-btn:hover {
  color: #fff;
  box-shadow: inset 0 0 0 1px rgba(226, 196, 122, 0.45);
}

.hl-icon-btn:active {
  transform: scale(0.94);
}

.hl-icon-btn[aria-pressed="false"] {
  color: #626d8a;
}

.hl-balance-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 13px 0 9px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(19, 27, 48, 0.96), rgba(9, 13, 25, 0.98));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 0 1px rgba(226, 196, 122, 0.38),
    0 6px 16px -8px rgba(0, 0, 0, 0.8);
}

.hl-coin {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  flex-shrink: 0;
  background: radial-gradient(circle at 32% 28%, #fff6d6 0%, #e2c47a 42%, #9a6e1d 100%);
  box-shadow: inset 0 -1px 2px rgba(0, 0, 0, 0.4), 0 0 8px rgba(226, 196, 122, 0.35);
}

/* ---------------- Casino Console Panels & Center Felt ---------------- */
.hl-console-card {
  position: relative;
  background: linear-gradient(180deg, rgba(14, 20, 38, 0.94) 0%, rgba(8, 12, 24, 0.97) 100%);
  border: 1px solid rgba(226, 196, 122, 0.16);
  border-radius: 18px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 22px 46px -26px rgba(0, 0, 0, 0.92);
}

.hl-arena-felt {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  background:
    radial-gradient(ellipse 68% 58% at 50% 44%, rgba(226, 196, 122, 0.08) 0%, transparent 64%),
    radial-gradient(ellipse 84% 76% at 50% 48%, #112645 0%, #09152b 54%, #050a16 100%);
  border: 1px solid rgba(226, 196, 122, 0.28);
  box-shadow:
    inset 0 1px 0 rgba(255, 245, 214, 0.14),
    inset 0 0 64px rgba(0, 0, 0, 0.54),
    0 30px 70px -26px rgba(0, 0, 0, 0.96);
}

.hl-arena-felt::before {
  content: "";
  position: absolute;
  inset: 10px;
  border-radius: 16px;
  border: 1px solid rgba(226, 196, 122, 0.13);
  pointer-events: none;
}

.hl-arena-felt::after {
  content: "";
  position: absolute;
  inset: 15px;
  border-radius: 12px;
  border: 1px dashed rgba(226, 196, 122, 0.06);
  pointer-events: none;
}

/* ---------------- Card Pedestal & 3D Flip System ---------------- */
.hl-card-stage {
  --hl-card-w: clamp(134px, min(14.5vw, 29dvh), 204px);
}

.hl-card-pedestal {
  position: relative;
  padding: 6px;
  border-radius: 18px;
  background: radial-gradient(circle at 50% 50%, rgba(226, 196, 122, 0.09), rgba(4, 8, 18, 0.65));
  box-shadow: inset 0 0 0 1px rgba(226, 196, 122, 0.18), 0 14px 28px -14px rgba(0, 0, 0, 0.85);
}

.hl-card-pedestal-primary {
  padding: 7px;
  background: radial-gradient(circle at 50% 45%, rgba(226, 196, 122, 0.16), rgba(5, 9, 20, 0.78));
  box-shadow:
    inset 0 0 0 1.5px rgba(226, 196, 122, 0.36),
    0 0 36px -12px rgba(226, 196, 122, 0.28),
    0 18px 34px -14px rgba(0, 0, 0, 0.9);
}

.hl-card-slot {
  position: relative;
  width: var(--hl-card-w);
  aspect-ratio: 5 / 7;
  perspective: 1400px;
  flex-shrink: 0;
}

.hl-card-placeholder {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 14px;
  border: 1.5px dashed rgba(226, 196, 122, 0.3);
  background: radial-gradient(circle at 50% 45%, rgba(19, 32, 60, 0.58), rgba(7, 11, 22, 0.8));
  box-shadow: inset 0 6px 20px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.hl-card-3d {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.56s cubic-bezier(0.22, 0.88, 0.3, 1.04);
  will-change: transform;
}

.hl-card-3d[data-face="up"] {
  transform: rotateY(180deg);
}

.hl-card-3d[data-anticipating="true"] {
  transform: translateY(-8px) scale(1.038);
}

.hl-card-3d[data-face="up"][data-anticipating="true"] {
  transform: rotateY(180deg) translateY(-8px) scale(1.038);
}

.hl-card-layer {
  position: absolute;
  inset: 0;
  border-radius: 14px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
}

.hl-card-layer-back {
  transform: rotateY(0deg);
  box-shadow:
    0 20px 38px -12px rgba(0, 0, 0, 0.92),
    0 4px 14px -4px rgba(0, 0, 0, 0.65);
}

.hl-card-layer-front {
  transform: rotateY(180deg);
  box-shadow:
    0 24px 44px -12px rgba(0, 0, 0, 0.94),
    0 6px 16px -4px rgba(0, 0, 0, 0.65);
}

.hl-card-front-surface {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 14px;
  background:
    radial-gradient(circle at 20% 15%, rgba(255, 255, 255, 0.72), transparent 55%),
    linear-gradient(155deg, #fffdf8 0%, #f7f0e1 55%, #e8dcc2 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.95),
    inset 0 0 0 2px rgba(196, 152, 62, 0.48),
    inset 0 -3px 10px rgba(145, 118, 66, 0.14);
  container-type: inline-size;
  user-select: none;
}

.hl-card-back-surface {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 14px;
  box-shadow:
    inset 0 0 0 1px rgba(255, 248, 228, 0.75),
    0 18px 34px -14px rgba(0, 0, 0, 0.9);
  user-select: none;
}

.hl-card-outcome-correct {
  box-shadow:
    0 0 0 2.5px rgba(52, 211, 153, 0.94),
    0 0 30px rgba(16, 185, 129, 0.48),
    0 22px 42px -12px rgba(0, 0, 0, 0.9);
}

.hl-card-outcome-incorrect {
  box-shadow:
    0 0 0 2.5px rgba(251, 113, 133, 0.94),
    0 0 30px rgba(225, 29, 72, 0.45),
    0 22px 42px -12px rgba(0, 0, 0, 0.9);
}

.hl-card-outcome-tie {
  box-shadow:
    0 0 0 2.5px rgba(226, 196, 122, 0.95),
    0 0 28px rgba(226, 196, 122, 0.4),
    0 22px 42px -12px rgba(0, 0, 0, 0.9);
}

/* ---------------- Tactile HIGHER / LOWER Action Plates ---------------- */
.hl-pred-btn {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 66px;
  padding: 11px 16px;
  border-radius: 15px;
  color: #fff;
  transition: transform 0.14s ease, filter 0.18s ease, box-shadow 0.2s ease, opacity 0.2s ease;
  user-select: none;
}

.hl-pred-btn::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.14) 50%, transparent 65%);
  transform: translateX(-130%);
  transition: transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
  pointer-events: none;
}

.hl-pred-btn:hover:not(:disabled)::after {
  transform: translateX(130%);
}

.hl-pred-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  filter: brightness(1.08);
}

.hl-pred-btn:active:not(:disabled) {
  transform: translateY(0) scale(0.985);
}

.hl-pred-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.hl-pred-btn[data-chosen="true"] {
  opacity: 1 !important;
  transform: translateY(-1px) scale(1.01);
  filter: brightness(1.12);
}

.hl-pred-btn[data-unchosen="true"] {
  opacity: 0.28 !important;
}

.hl-pred-higher {
  background: linear-gradient(180deg, #16865f 0%, #0d5c40 58%, #093e2b 100%);
  box-shadow:
    inset 0 1px 0 rgba(167, 243, 208, 0.38),
    inset 0 0 0 1px rgba(52, 211, 153, 0.55),
    0 14px 28px -12px rgba(16, 185, 129, 0.55);
}

.hl-pred-higher[data-chosen="true"] {
  box-shadow:
    inset 0 1px 0 rgba(209, 250, 229, 0.5),
    0 0 0 2px #6ee7b7,
    0 14px 32px -8px rgba(16, 185, 129, 0.75);
}

.hl-pred-lower {
  background: linear-gradient(180deg, #a81c3b 0%, #761127 58%, #4d0a19 100%);
  box-shadow:
    inset 0 1px 0 rgba(254, 205, 211, 0.34),
    inset 0 0 0 1px rgba(251, 113, 133, 0.55),
    0 14px 28px -12px rgba(225, 29, 72, 0.55);
}

.hl-pred-lower[data-chosen="true"] {
  box-shadow:
    inset 0 1px 0 rgba(255, 228, 230, 0.48),
    0 0 0 2px #fda4af,
    0 14px 32px -8px rgba(225, 29, 72, 0.75);
}

/* ---------------- Metallic Gold CTAs & Casino Chips ---------------- */
.hl-cta-gold {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 18px;
  border-radius: 13px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #1c1303;
  background: linear-gradient(180deg, #fff3cc 0%, #e5bf67 48%, #b27f20 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.8),
    inset 0 -2px 0 rgba(122, 82, 12, 0.45),
    0 12px 26px -10px rgba(226, 196, 122, 0.58);
  transition: transform 0.14s ease, filter 0.18s ease, opacity 0.18s ease;
}

.hl-cta-gold::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.5) 50%, transparent 65%);
  transform: translateX(-130%);
  transition: transform 0.75s cubic-bezier(0.2, 0.8, 0.2, 1);
  pointer-events: none;
}

.hl-cta-gold:hover:not(:disabled)::after {
  transform: translateX(130%);
}

.hl-cta-gold:hover:not(:disabled) {
  transform: translateY(-1px);
  filter: brightness(1.06);
}

.hl-cta-gold:active:not(:disabled) {
  transform: scale(0.98);
}

.hl-cta-gold:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.hl-collect-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 16px;
  border-radius: 13px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #fff6dc;
  background: linear-gradient(180deg, rgba(16, 185, 129, 0.28) 0%, rgba(16, 185, 129, 0.14) 100%);
  box-shadow:
    inset 0 1px 0 rgba(167, 243, 208, 0.35),
    inset 0 0 0 1.5px rgba(52, 211, 153, 0.65),
    0 12px 24px -10px rgba(16, 185, 129, 0.45);
  transition: transform 0.14s ease, background 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
}

.hl-collect-btn:hover:not(:disabled) {
  background: linear-gradient(180deg, rgba(16, 185, 129, 0.38) 0%, rgba(16, 185, 129, 0.2) 100%);
  box-shadow: inset 0 0 0 1.5px rgba(110, 231, 183, 0.9), 0 14px 28px -10px rgba(16, 185, 129, 0.6);
}

.hl-collect-btn:active:not(:disabled) {
  transform: scale(0.985);
}

/* Tactile Casino Bet Chips */
.hl-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 33px;
  min-width: 44px;
  padding: 0 10px;
  border-radius: 999px;
  font-family: var(--font-num), ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 700;
  color: #e6ebf7;
  background: linear-gradient(180deg, #1b2542 0%, #0e1428 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.15),
    inset 0 0 0 3px rgba(7, 10, 20, 0.7),
    0 4px 10px -4px rgba(0, 0, 0, 0.8);
  transition: transform 0.14s ease, box-shadow 0.16s ease, color 0.16s ease, background 0.16s ease;
}

.hl-chip:hover:not(:disabled) {
  transform: translateY(-2px);
  color: #fff;
  box-shadow:
    inset 0 0 0 1px rgba(226, 196, 122, 0.65),
    inset 0 0 0 3px rgba(7, 10, 20, 0.7),
    0 6px 14px -4px rgba(226, 196, 122, 0.3);
}

.hl-chip:active:not(:disabled) {
  transform: scale(0.95);
}

.hl-chip:disabled {
  opacity: 0.36;
  cursor: not-allowed;
}

.hl-chip[aria-pressed="true"] {
  color: #1c1303;
  background: linear-gradient(180deg, #fff1c2 0%, #dfb85b 60%, #b58321 100%);
  box-shadow:
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.75),
    inset 0 0 0 3.5px rgba(154, 109, 25, 0.55),
    0 6px 16px -4px rgba(226, 196, 122, 0.65);
}

/* ---------------- Responsive Breakpoints ---------------- */
@media (max-width: 1023px) {
  .hl-card-stage {
    --hl-card-w: clamp(136px, 22vw, 182px);
  }
}

@media (max-width: 640px) {
  .hl-header {
    height: 48px;
    padding-left: max(10px, env(safe-area-inset-left, 0px));
    padding-right: max(10px, env(safe-area-inset-right, 0px));
  }
  .hl-btn-ghost {
    height: 34px;
    padding: 0 9px;
  }
  .hl-icon-btn {
    width: 34px;
    height: 34px;
  }
  .hl-balance-pill {
    height: 34px;
    padding: 0 10px 0 7px;
  }
  .hl-card-stage {
    --hl-card-w: clamp(108px, 30vw, 134px);
  }
  .hl-card-pedestal {
    padding: 4px;
    border-radius: 16px;
  }
  .hl-pred-btn {
    min-height: 62px;
    padding: 9px 12px;
  }
}

@media (max-height: 640px) and (min-width: 1024px) {
  .hl-header {
    height: 46px;
  }
  .hl-console-card {
    padding: 10px 12px;
    border-radius: 15px;
  }
  .hl-card-stage {
    --hl-card-w: clamp(118px, min(12.8vw, 27dvh), 166px);
  }
  .hl-pred-btn {
    min-height: 56px;
    padding: 8px 14px;
  }
  .hl-chip {
    height: 29px;
    font-size: 11.5px;
  }
  .hl-cta-gold,
  .hl-collect-btn {
    min-height: 40px;
  }
}

@media (max-height: 540px) and (orientation: landscape) and (max-width: 1023px) {
  .hl-header {
    height: 44px;
  }
  .hl-card-stage {
    --hl-card-w: clamp(92px, 24dvh, 128px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hl-card-3d {
    transition-duration: 0.08s;
  }
  .hl-pred-btn:hover:not(:disabled),
  .hl-cta-gold:hover:not(:disabled),
  .hl-chip:hover:not(:disabled) {
    transform: none;
  }
  .hl-pred-btn::after,
  .hl-cta-gold::after {
    display: none;
  }
}
`;
