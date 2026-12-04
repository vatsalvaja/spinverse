"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Eye, History } from "lucide-react";
import { AButton, ALinkButton, Badge, Card, Pagination, StatCard, Th } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/utils";
import type { ImportSession, ImportMethod } from "./_lib/bulkImportTypes";
import { getImportHistoryForMaster, downloadCsvString, buildCsvString } from "./_lib/bulkImportUtils";

interface ImportHistoryPanelProps {
  masterId: string;
  /** If provided, we refresh the view by watching this key change */
  refreshKey?: number;
}

export function ImportHistoryPanel({ masterId, refreshKey }: ImportHistoryPanelProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const sessions = useMemo(
    () => getImportHistoryForMaster(masterId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [masterId, refreshKey],
  );

  const pages = Math.max(1, Math.ceil(sessions.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = sessions.slice((cur - 1) * pageSize, cur * pageSize);

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <History className="h-5 w-5" />
        </span>
        <p className="mt-4 text-sm font-semibold text-slate-900">No import history yet</p>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Completed bulk imports will appear here. Run your first import to get started.
        </p>
      </div>
    );
  }

  const downloadSessionReport = (session: ImportSession) => {
    const headers = ["Row", "Name", "Username", "Email", "Status", "Message"];
    const rows = session.results.map((r) => [r.rowNumber, r.name, r.username, r.email, r.status, r.message]);
    downloadCsvString(`import_report_${session.id}.csv`, buildCsvString(headers, rows));
  };

  const methodLabel = (m: ImportMethod) => (m === "csv" ? "CSV Upload" : "Manual Entry");

  const statusFor = (s: ImportSession) =>
    s.failed === 0 ? "success" : s.created === 0 ? "failed" : "partial";

  const statusBadge = (s: ImportSession) => {
    const st = statusFor(s);
    if (st === "success") return <Badge tone="green">Success</Badge>;
    if (st === "failed") return <Badge tone="red">Failed</Badge>;
    return <Badge tone="amber">Partial</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70">
            <tr>
              <Th>Import ID</Th>
              <Th>Date &amp; Time</Th>
              <Th>Method</Th>
              <Th>Filename</Th>
              <Th align="right">Total</Th>
              <Th align="right">Created</Th>
              <Th align="right">Failed</Th>
              <Th align="right">Skipped</Th>
              <Th>Status</Th>
              <Th align="right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map((session) => (
              <>
                <tr key={session.id} className="hover:bg-slate-50/60">
                  <td className="ad-mono px-4 py-3 text-xs text-slate-700">{session.id}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(session.finishedAt)}</td>
                  <td className="px-4 py-3 text-slate-700">{methodLabel(session.method)}</td>
                  <td className="max-w-[140px] truncate px-4 py-3 text-slate-500" title={session.filename}>
                    {session.filename || "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">{session.totalRows}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-700">{session.created}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-rose-600">{session.failed}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-500">{session.skipped}</td>
                  <td className="px-4 py-3">{statusBadge(session)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <AButton
                        size="sm"
                        variant="ghost"
                        onClick={() => setExpanded(expanded === session.id ? null : session.id)}
                      >
                        <Eye className="h-3.5 w-3.5" /> {expanded === session.id ? "Hide" : "Details"}
                      </AButton>
                      <AButton size="sm" variant="ghost" onClick={() => downloadSessionReport(session)}>
                        <Download className="h-3.5 w-3.5" />
                      </AButton>
                    </div>
                  </td>
                </tr>

                {/* Expanded details sub-row */}
                {expanded === session.id && (
                  <tr key={`${session.id}-detail`}>
                    <td colSpan={10} className="bg-slate-50/60 px-4 py-4">
                      <SessionDetailTable session={session} />
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={cur} pageSize={pageSize} total={sessions.length} onPage={setPage} />
    </div>
  );
}

function SessionDetailTable({ session }: { session: ImportSession }) {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const pages = Math.max(1, Math.ceil(session.results.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = session.results.slice((cur - 1) * pageSize, cur * pageSize);

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Import detail — {session.id}</p>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[500px] text-xs">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Row</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Name</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Username</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Status</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {visible.map((r) => (
              <tr key={r.rowNumber}>
                <td className="px-3 py-2 tabular-nums text-slate-400">{r.rowNumber}</td>
                <td className="px-3 py-2 font-medium text-slate-800">{r.name || "—"}</td>
                <td className="ad-mono px-3 py-2 text-slate-600">{r.username || "—"}</td>
                <td className="px-3 py-2">
                  <span
                    className={
                      r.status === "created"
                        ? "text-emerald-700 font-semibold"
                        : r.status === "failed"
                        ? "text-rose-700 font-semibold"
                        : "text-slate-500"
                    }
                  >
                    {r.status}
                  </span>
                </td>
                <td className="max-w-[300px] px-3 py-2 text-slate-500">{r.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={cur} pageSize={pageSize} total={session.results.length} onPage={setPage} />
    </div>
  );
}
