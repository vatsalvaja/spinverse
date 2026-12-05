import type { Card, PredictionOutcome } from "../../engine";
import { formatCardFull } from "../../engine";
import { cn } from "@spinverse/game-sdk";
import { CardBack } from "./CardBack";
import { CardFace } from "./CardFace";

interface CardRevealProps {
  card: Card | null;
  faceUp: boolean;
  anticipating?: boolean;
  outcome?: PredictionOutcome | null;
  slotLabel: string;
  showShoeStack?: boolean;
}

/**
 * 3D card reveal pedestal with physical deck-shoe stack layers underneath,
 * smooth Y-axis flip, mid-flip elevation, and emerald/crimson/gold outcome aura.
 */
export function CardReveal({
  card,
  faceUp,
  anticipating = false,
  outcome = null,
  slotLabel,
  showShoeStack = false,
}: CardRevealProps) {
  const showFront = faceUp && card !== null;
  const aria = showFront ? `${slotLabel}: ${formatCardFull(card)}` : `${slotLabel}: face-down card`;

  const outcomeClass =
    outcome === "correct"
      ? "hl-card-outcome-correct"
      : outcome === "incorrect"
        ? "hl-card-outcome-incorrect"
        : outcome === "tie"
          ? "hl-card-outcome-tie"
          : "";

  return (
    <div className="hl-card-slot" role="img" aria-label={aria}>
      {showShoeStack && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 translate-x-[5px] translate-y-[6px] rounded-[14px] bg-[#cfc4ae]/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 translate-x-[2.5px] translate-y-[3px] rounded-[14px] bg-[#ebe2cf]/50"
          />
        </>
      )}

      <div
        className="hl-card-3d"
        data-face={showFront ? "up" : "down"}
        data-anticipating={anticipating ? "true" : "false"}
      >
        <div className="hl-card-layer hl-card-layer-back">
          <CardBack />
        </div>
        <div className={cn("hl-card-layer hl-card-layer-front", outcomeClass)}>
          {card && <CardFace card={card} />}
        </div>
      </div>
    </div>
  );
}
