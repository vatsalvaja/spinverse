import type { Suit } from "../../engine";

interface SuitIconProps {
  suit: Suit;
  className?: string;
}

/**
 * Refined, sculpted vector suit symbols with crisp silhouettes at both corner-pip and centerpiece sizes.
 */
export function SuitIcon({ suit, className }: SuitIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true" focusable="false">
      {suit === "H" && (
        <path d="M12 21.6l-1.35-1.22C5.2 15.48 1.8 12.38 1.8 8.4 1.8 5.25 4.26 2.8 7.4 2.8c1.82 0 3.55.86 4.6 2.22C13.05 3.66 14.78 2.8 16.6 2.8c3.14 0 5.6 2.45 5.6 5.6 0 3.98-3.4 7.08-8.85 11.98L12 21.6z" />
      )}
      {suit === "D" && (
        <path d="M12 1.4C14.2 5.4 17.6 9.1 21.2 12c-3.6 2.9-7 6.6-9.2 10.6C9.8 18.6 6.4 14.9 2.8 12 6.4 9.1 9.8 5.4 12 1.4z" />
      )}
      {suit === "S" && (
        <path d="M12 1.6C9.1 5.8 2.8 9.3 2.8 14.2c0 2.85 2.15 4.85 4.85 4.85 1.55 0 2.9-.68 3.8-1.78-.22 1.78-.98 3.28-2.45 5.13h6c-1.47-1.85-2.23-3.35-2.45-5.13.9 1.1 2.25 1.78 3.8 1.78 2.7 0 4.85-2 4.85-4.85C21.2 9.3 14.9 5.8 12 1.6z" />
      )}
      {suit === "C" && (
        <>
          <circle cx="12" cy="6.9" r="4.35" />
          <circle cx="6.7" cy="14.1" r="4.35" />
          <circle cx="17.3" cy="14.1" r="4.35" />
          <path d="M12 11.2c0 4.4-1.05 7.75-2.95 10.8h5.9c-1.9-3.05-2.95-6.4-2.95-10.8z" />
        </>
      )}
    </svg>
  );
}
