"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, XCircle, AlertTriangle, SkipForward, Clock } from "lucide-react";
import { AButton, ALinkButton, Badge, Card, Pagination, StatCard, Th } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/utils";
import type { ImportResultRow, ImportResultStatus, ImportSession } from "./_lib/bulkImportTypes";

type ResultFilter = "all" | ImportResultStatus;

interface ImportResultsProps {
  session: ImportSession;
  onStartAnother: () => void;
  onDownloadFailed: () => void;
  onDownloadFull: () => void;
}

export function ImportResults({
  session,
  onStartAnother,
  onDownloadFailed,
  onDownloadFull,
}: ImportResultsProps) {
  const [filter, setFilter] = useState<ResultFilter>("all");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const elapsed = useMemo(() => {
    const ms = new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime();
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  }, [session]);

  const filtered = useMemo(() => {
    if (filter === "all") return session.results;
    return session.results.filter((r) => r.status === filter);
  }, [session.results, filter]);

  const counts = useMemo(() => {
    const c = { created: 0, failed: 0, skipped: 0, duplicate: 0 };
    for (const r of session.results) {
      if (r.status in c) c[r.status as keyof typeof c]++;
    }
    return c;
  }, [session.results]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = filtered.slice((cur - 1) * pageSize, cur * pageSize);

  const statusBadge = (s: ImportResultStatus) => {
    if (s === "created") return <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Created</Badge>;
    if (s === "failed") return <Badge tone="red"><XCircle className="h-3 w-3" /> Failed</Badge>;
    if (s === "duplicate") return <Badge tone="amber"><AlertTriangle className="h-3 w-3" /> Duplicate</Badge>;
    return <Badge tone="slate"><SkipForward className="h-3 w-3" /> Skipped</Badge>;
  };

  const filterLabel = (s: ResultFilter) => {
    if (s === "all") return `All (${session.results.length})`;
    if (s === "created") return `Created (${counts.created})`;
    if (s === "failed") return `Failed (${counts.failed})`;
    if (s === "duplicate") return `Duplicate (${counts.duplicate})`;
    return `Skipped (${counts.skipped})`;
  };

  return (
    <div className="space-y-6">
      {/* Result banner */}
      <div
        className={cn(
          "rounded-xl border px-5 py-4",
          session.failed === 0
            ? "border-emerald-200 bg-emerald-50"
            : "border-amber-200 bg-amber-50",
        )}
      >
        <p className={cn("text-base font-semibold", session.failed === 0 ? "text-emerald-800" : "text-amber-800")}>
          {session.failed === 0
            ? `✓ Import complete — ${session.created} client${session.created !== 1 ? "s" : ""} created successfully!`
            : `Import finished with ${session.failed} failure${session.failed !== 1 ? "s" : ""}. ${session.created} of ${session.totalRows} records were created.`}
        </p>
        <p className="mt-0.5 text-sm text-slate-500">
          Import ID: <span className="ad-mono">{session.id}</span> · Completed {formatDateTime(session.finishedAt)} · Took {elapsed}
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Records" value={String(session.totalRows)} icon={<Clock />} hint="in this batch" />
        <StatCard label="Successfully Created" value={String(session.created)} icon={<CheckCircle2 />} hint="new client accounts" />
        <StatCard label="Failed" value={String(session.failed)} icon={<XCircle />} hint={session.failed > 0 ? "see details below" : "no failures"} />
        <StatCard label="Skipped / Duplicate" value={String(session.skipped)} icon={<SkipForward />} hint="not imported" />
      </div>

      {/* Results table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "created", "failed", "duplicate", "skipped"] as ResultFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => { setFilter(f); setPage(1); }}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition capitalize",
                  filter === f
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
                )}
              >
                {filterLabel(f)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {counts.failed > 0 && (
              <AButton size="sm" variant="ghost" onClick={onDownloadFailed}>
                <Download className="h-3.5 w-3.5" /> Failed records
              </AButton>
            )}
            <AButton size="sm" variant="ghost" onClick={onDownloadFull}>
              <Download className="h-3.5 w-3.5" /> Full report
            </AButton>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70">
              <tr>
                <Th>Row</Th>
                <Th>Name</Th>
                <Th>Username</Th>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Message</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => (
                <tr
                  key={row.rowNumber}
                  className={cn(
                    "hover:bg-slate-50/60",
                    row.status === "failed" && "bg-rose-50/30",
                    row.status === "created" && "bg-emerald-50/20",
                  )}
                >
                  <td className="px-4 py-3 text-xs tabular-nums text-slate-400">{row.rowNumber}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.name || "—"}</td>
                  <td className="ad-mono px-4 py-3 text-[13px] text-slate-700">{row.username ? `@${row.username}` : "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{row.email || "—"}</td>
                  <td className="px-4 py-3">{statusBadge(row.status)}</td>
                  <td className="max-w-[280px] px-4 py-3 text-xs text-slate-500">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination page={cur} pageSize={pageSize} total={filtered.length} onPage={setPage} />
      </Card>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center gap-3">
        <ALinkButton href="/master/clients">View My Clients</ALinkButton>
        <AButton variant="primary" onClick={onStartAnother}>
          Start another import
        </AButton>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Processing step (live progress)                                      */
/* ------------------------------------------------------------------ */
interface ProcessingStepProps {
  processed: number;
  total: number;
}

export function ProcessingStep({ processed, total }: ProcessingStepProps) {
  const pct = total === 0 ? 0 : Math.round((processed / total) * 100);

  return (
    <div className="flex flex-col items-center gap-6 py-16">
      <div className="relative h-20 w-20">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="12" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="#0f172a"
            strokeWidth="12"
            strokeDasharray={`${2 * Math.PI * 42}`}
            strokeDashoffset={`${2 * Math.PI * 42 * (1 - pct / 100)}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.2s ease" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums text-slate-900">
          {pct}%
        </span>
      </div>
      <div className="text-center">
        <p className="text-base font-semibold text-slate-900">Creating clients…</p>
        <p className="mt-1 text-sm text-slate-500">
          {processed.toLocaleString("en-US")} of {total.toLocaleString("en-US")} processed
        </p>
      </div>
      <p className="text-xs text-slate-400">Please do not close this page</p>
    </div>
  );
}
