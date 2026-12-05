import type { Card } from "../../engine";
import { formatCardFull, rankLabel } from "../../engine";
import { SuitIcon } from "./SuitIcon";

const CRIMSON_SUIT = "#b3192c";
const OBSIDIAN_SUIT = "#111626";

export const suitColorHex = (suit: Card["suit"]): string =>
  suit === "H" || suit === "D" ? CRIMSON_SUIT : OBSIDIAN_SUIT;

type PipCoord = readonly [x: number, y: number, inverted?: boolean];

/** Authentic playing-card pip constellations (2–10) inside the inner card frame. */
const PIP_LAYOUTS: Record<number, readonly PipCoord[]> = {
  2: [
    [50, 14],
    [50, 86, true],
  ],
  3: [
    [50, 14],
    [50, 50],
    [50, 86, true],
  ],
  4: [
    [25, 14],
    [75, 14],
    [25, 86, true],
    [75, 86, true],
  ],
  5: [
    [25, 14],
    [75, 14],
    [50, 50],
    [25, 86, true],
    [75, 86, true],
  ],
  6: [
    [25, 14],
    [75, 14],
    [25, 50],
    [75, 50],
    [25, 86, true],
    [75, 86, true],
  ],
  7: [
    [25, 14],
    [75, 14],
    [50, 32],
    [25, 50],
    [75, 50],
    [25, 86, true],
    [75, 86, true],
  ],
  8: [
    [25, 14],
    [75, 14],
    [50, 32],
    [25, 50],
    [75, 50],
    [50, 68, true],
    [25, 86, true],
    [75, 86, true],
  ],
  9: [
    [25, 12],
    [75, 12],
    [25, 37],
    [75, 37],
    [50, 50],
    [25, 63, true],
    [75, 63, true],
    [25, 88, true],
    [75, 88, true],
  ],
  10: [
    [25, 12],
    [75, 12],
    [50, 25],
    [25, 37],
    [75, 37],
    [25, 63, true],
    [75, 63, true],
    [50, 75, true],
    [25, 88, true],
    [75, 88, true],
  ],
};

function CourtCrown({ rank }: { rank: number }) {
  return (
    <svg viewBox="0 0 48 24" className="h-[13cqw] w-[26cqw]" fill="none" aria-hidden="true">
      {rank === 13 && (
        <path
          d="M6 19 L9 7 L17 13 L24 4 L31 13 L39 7 L42 19 Z"
          fill="#c99b3b"
          stroke="#7e5b17"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
      {rank === 12 && (
        <path
          d="M8 19 L12 8 L19 14 L24 5 L29 14 L36 8 L40 19 Z"
          fill="#d6ad52"
          stroke="#8a651b"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
      {rank === 11 && (
        <path
          d="M11 19 L15 9 L24 13 L33 9 L37 19 Z"
          fill="#c2953a"
          stroke="#7a5718"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
      <rect x="8" y="19" width="32" height="2.6" rx="1.2" fill="#9e7422" />
    </svg>
  );
}

interface CardFaceProps {
  card: Card;
  className?: string;
}

/**
 * Museum-grade luxury playing card face:
 * - Warm pearl-ivory linen stock with double gold-bronze hairline rules
 * - Crisp corner rank + pip indices
 * - Authentic symmetrical pip layouts for 2–10, bespoke royal crest for J/Q/K, and ornate medallion for Ace
 */
export function CardFace({ card, className = "" }: CardFaceProps) {
  const color = suitColorHex(card.suit);
  const label = rankLabel(card.rank);
  const isRed = card.suit === "H" || card.suit === "D";
  const isCourt = card.rank >= 11 && card.rank <= 13;
  const isAce = card.rank === 14;
  const pips = PIP_LAYOUTS[card.rank];

  return (
    <div
      className={`hl-card-front-surface ${className}`}
      style={{ color }}
      aria-label={formatCardFull(card)}
    >
      {/* Subtle ivory linen inner rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[4.8%] rounded-[9px] border"
        style={{
          borderColor: "rgba(176, 134, 54, 0.34)",
          boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.65)",
        }}
      />

      {/* Top-left corner index */}
      <div className="absolute left-[6.8%] top-[5.5%] flex flex-col items-center leading-none">
        <span
          className="hl-num font-extrabold"
          style={{
            fontSize: label === "10" ? "14.5cqw" : "17cqw",
            letterSpacing: label === "10" ? "-0.08em" : "-0.02em",
          }}
        >
          {label}
        </span>
        <SuitIcon suit={card.suit} className="mt-[1.4cqw] h-[11.5cqw] w-[11.5cqw]" />
      </div>

      {/* Bottom-right inverted corner index */}
      <div className="absolute bottom-[5.5%] right-[6.8%] flex rotate-180 flex-col items-center leading-none">
        <span
          className="hl-num font-extrabold"
          style={{
            fontSize: label === "10" ? "14.5cqw" : "17cqw",
            letterSpacing: label === "10" ? "-0.08em" : "-0.02em",
          }}
        >
          {label}
        </span>
        <SuitIcon suit={card.suit} className="mt-[1.4cqw] h-[11.5cqw] w-[11.5cqw]" />
      </div>

      {/* Central Artwork */}
      {pips ? (
        <div className="pointer-events-none absolute inset-x-[20%] inset-y-[12%]" aria-hidden="true">
          {pips.map(([x, y, inverted], idx) => (
            <div
              key={idx}
              className="absolute"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: `translate(-50%, -50%)${inverted ? " rotate(180deg)" : ""}`,
              }}
            >
              <SuitIcon suit={card.suit} className="h-[16.5cqw] w-[16.5cqw] drop-shadow-[0_1px_1px_rgba(0,0,0,0.08)]" />
            </div>
          ))}
        </div>
      ) : isCourt ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[17%] inset-y-[13%] flex flex-col items-center justify-between overflow-hidden rounded-lg border p-[6cqw]"
          style={{
            borderColor: isRed ? "rgba(179, 25, 44, 0.28)" : "rgba(17, 22, 38, 0.24)",
            background: isRed
              ? "linear-gradient(180deg, rgba(179,25,44,0.07) 0%, rgba(212,175,79,0.09) 50%, rgba(179,25,44,0.07) 100%)"
              : "linear-gradient(180deg, rgba(17,22,38,0.06) 0%, rgba(212,175,79,0.11) 50%, rgba(17,22,38,0.06) 100%)",
          }}
        >
          <div className="flex w-full items-center justify-between opacity-75">
            <span className="hl-serif text-[13cqw] font-bold leading-none">{label}</span>
            <SuitIcon suit={card.suit} className="h-[10cqw] w-[10cqw]" />
          </div>

          <div className="flex flex-col items-center gap-[2cqw]">
            <CourtCrown rank={card.rank} />
            <div className="relative flex items-center justify-center">
              <div
                className="absolute h-[28cqw] w-[28cqw] rotate-45 rounded-sm border"
                style={{ borderColor: "rgba(182, 138, 56, 0.35)" }}
              />
              <SuitIcon
                suit={card.suit}
                className="relative h-[22cqw] w-[22cqw] drop-shadow-[0_2px_3px_rgba(0,0,0,0.15)]"
              />
            </div>
          </div>

          <div className="flex w-full rotate-180 items-center justify-between opacity-75">
            <span className="hl-serif text-[13cqw] font-bold leading-none">{label}</span>
            <SuitIcon suit={card.suit} className="h-[10cqw] w-[10cqw]" />
          </div>
        </div>
      ) : isAce ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[17%] inset-y-[14%] flex flex-col items-center justify-center"
        >
          <svg viewBox="0 0 120 120" className="absolute h-[58cqw] w-[58cqw] opacity-85" fill="none">
            <circle cx="60" cy="60" r="52" stroke="#c5993b" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.65" />
            <circle cx="60" cy="60" r="44" stroke={color} strokeWidth="0.8" strokeOpacity="0.24" />
            <polygon points="60,4 64,12 60,16 56,12" fill="#c5993b" opacity="0.7" />
            <polygon points="60,116 64,108 60,104 56,108" fill="#c5993b" opacity="0.7" />
            <polygon points="4,60 12,56 16,60 12,64" fill="#c5993b" opacity="0.7" />
            <polygon points="116,60 108,56 104,60 108,64" fill="#c5993b" opacity="0.7" />
          </svg>
          <SuitIcon
            suit={card.suit}
            className="relative h-[38cqw] w-[38cqw] drop-shadow-[0_3px_6px_rgba(0,0,0,0.18)]"
          />
        </div>
      ) : null}
    </div>
  );
}
