"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImportStep } from "./_lib/bulkImportTypes";

interface StepDef {
  key: ImportStep;
  label: string;
  shortLabel: string;
}

export const STEP_DEFS: StepDef[] = [
  { key: "choose-method", label: "Choose Method", shortLabel: "Method" },
  { key: "add-data", label: "Add Client Data", shortLabel: "Data" },
  { key: "validate", label: "Validate", shortLabel: "Validate" },
  { key: "preview", label: "Preview & Review", shortLabel: "Preview" },
  { key: "confirm", label: "Confirm", shortLabel: "Confirm" },
  { key: "results", label: "Import Results", shortLabel: "Results" },
];

const STEP_ORDER: ImportStep[] = [
  "choose-method",
  "add-data",
  "validate",
  "preview",
  "confirm",
  "processing",
  "results",
];

export function stepIndex(step: ImportStep): number {
  return STEP_ORDER.indexOf(step);
}

export function StepIndicator({ current }: { current: ImportStep }) {
  const currentIdx = stepIndex(current === "processing" ? "results" : current);

  return (
    <nav aria-label="Import steps" className="mb-8">
      <ol className="flex flex-wrap items-center gap-2 sm:gap-0">
        {STEP_DEFS.map((def, i) => {
          const defIdx = stepIndex(def.key);
          const done = defIdx < currentIdx;
          const active = defIdx === currentIdx;
          const isLast = i === STEP_DEFS.length - 1;
          return (
            <li key={def.key} className="flex items-center">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition",
                    done
                      ? "bg-emerald-500 text-white"
                      : active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-500",
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : <span>{i + 1}</span>}
                </span>
                <span
                  className={cn(
                    "text-[13px] font-medium",
                    active ? "text-slate-900" : done ? "text-emerald-600" : "text-slate-400",
                  )}
                >
                  <span className="hidden sm:inline">{def.label}</span>
                  <span className="sm:hidden">{def.shortLabel}</span>
                </span>
              </div>
              {!isLast && (
                <div
                  className={cn(
                    "mx-3 h-px w-6 flex-shrink-0 sm:w-10",
                    done ? "bg-emerald-400" : "bg-slate-200",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
