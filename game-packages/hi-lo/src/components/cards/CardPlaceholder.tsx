import { CardBack } from "./CardBack";

interface CardPlaceholderProps {
  label: string;
  sublabel?: string;
  showDeckStack?: boolean;
}

/**
 * Recessed gilded felt card slot or stacked card shoe preview.
 */
export function CardPlaceholder({ label, sublabel, showDeckStack = false }: CardPlaceholderProps) {
  if (showDeckStack) {
    return (
      <div className="relative h-full w-full">
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-[5px] translate-y-[6px] rounded-[14px] bg-[#d8ceb9] opacity-30 shadow-lg"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-[2.5px] translate-y-[3px] rounded-[14px] bg-[#ece3cf] opacity-55 shadow-md"
        />
        <CardBack />
      </div>
    );
  }

  return (
    <div className="hl-card-placeholder px-3 text-center">
      <div
        className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200/85 shadow-inner"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M12 4l6 6.5H6L12 4zm0 16l-6-6.5h12L12 20z" />
        </svg>
      </div>
      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-200/85">{label}</span>
      {sublabel && <span className="text-[11px] text-obsidian-300">{sublabel}</span>}
    </div>
  );
}
