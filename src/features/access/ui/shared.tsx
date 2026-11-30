"use client";

import { useMemo, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { AButton, ASelect, Badge, Card, EmptyState, ListingCard, ListingField, Pagination, ResponsiveDataView, SearchInput, Th, ViewModeToggle, type ListingViewMode, type Tone } from "@/components/admin/ui";
import { formatDateTime, formatPoints } from "@/lib/utils";
import { TX_KIND_LABEL, type AccessStatus, type CoinTx, type CoinTxKind } from "../types";

export function StatusPill({ status }: { status: AccessStatus }) {
  return <Badge tone={status === "active" ? "green" : "slate"} dot>{status === "active" ? "Active" : "Inactive"}</Badge>;
}

const KIND_TONE: Record<CoinTxKind, Tone> = { master_allocation: "gold", client_allocation: "blue", client_reclaim: "amber" };
export function KindBadge({ kind }: { kind: CoinTxKind }) {
  return <Badge tone={KIND_TONE[kind]}>{TX_KIND_LABEL[kind]}</Badge>;
}

export const coins = (n: number) => formatPoints(n);

/**
 * Searchable, paginated coin history. Pass `perspective` (an account id) to show amounts as in/out for that
 * account; without it the amount is shown plainly, as in the Super Admin's system-wide view.
 */
export function CoinTxTable({ txs, perspective, emptyBody = "Coin movements appear here as soon as coins are allocated." }: { txs: CoinTx[]; perspective?: string; emptyBody?: string }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [view, setView] = useState<ListingViewMode>("table");

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return txs.filter((t) => (kind === "all" || t.kind === kind) && (!s || [t.id, t.fromName, t.toName, t.note].join(" ").toLowerCase().includes(s)));
  }, [txs, q, kind]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = rows.slice((cur - 1) * pageSize, cur * pageSize);
  const filtersOn = !!q || kind !== "all";
  const reset = () => { setQ(""); setKind("all"); setPage(1); };

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-end">
        <div className="flex flex-1 flex-col gap-1 text-xs font-medium text-slate-500">
          <span>Search</span>
          <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Transaction ID, name or note" aria-label="Search coin transactions" />
        </div>
        <ASelect label="Type" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }} className="lg:w-52">
          <option value="all">All types</option>
          {Object.entries(TX_KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </ASelect>
        <ViewModeToggle mode={view} onChange={setView} />
      </div>
      {filtersOn && (
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2 text-[13px] text-slate-600">
          <span>{rows.length} matching {rows.length === 1 ? "transaction" : "transactions"}</span>
          <AButton variant="ghost" size="sm" onClick={reset}><RotateCcw className="h-3.5 w-3.5" /> Reset filters</AButton>
        </div>
      )}
      {!visible.length ? (
        <EmptyState title={filtersOn ? "No transactions found" : "No transactions yet"} body={filtersOn ? "Adjust the search or type filter to widen the results." : emptyBody} action={filtersOn ? <AButton onClick={reset}>Reset filters</AButton> : undefined} />
      ) : (
        <ResponsiveDataView
          mode={view}
          table={
            <table className="w-full min-w-[920px] text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <Th>Transaction ID</Th><Th>Type</Th><Th>From → To</Th><Th align="right">Coins</Th><Th align="right">Sender after</Th><Th align="right">Receiver after</Th><Th>Date and time</Th><Th>Note</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((t) => {
                  const sign = perspective ? (t.toId === perspective ? "+" : t.fromId === perspective ? "−" : "") : "";
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/60">
                      <td className="ad-mono px-4 py-3 text-[13px] text-slate-800">{t.id}</td>
                      <td className="px-4 py-3"><KindBadge kind={t.kind} /></td>
                      <td className="px-4 py-3"><span className="flex items-center gap-1.5 text-slate-800"><span className="font-medium">{t.fromName}</span><ArrowRight className="h-3.5 w-3.5 text-slate-400" /><span className="font-medium">{t.toName}</span></span></td>
                      <td className={`px-4 py-3 text-right font-semibold tabular-nums ${sign === "+" ? "text-emerald-700" : sign === "−" ? "text-rose-700" : "text-slate-900"}`}>{sign}{coins(t.amount)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-500">{t.fromBalanceAfter === null ? "Unlimited" : coins(t.fromBalanceAfter)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-900">{coins(t.toBalanceAfter)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(t.timestamp)}</td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-500" title={t.note}>{t.note || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          }
          cards={
            <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
              {visible.map((t) => {
                const sign = perspective ? (t.toId === perspective ? "+" : t.fromId === perspective ? "−" : "") : "";
                return (
                  <ListingCard key={t.id}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="ad-mono block truncate text-xs font-semibold text-slate-800">{t.id}</span>
                        <div className="mt-1"><KindBadge kind={t.kind} /></div>
                      </div>
                      <span className={`text-base font-bold tabular-nums ${sign === "+" ? "text-emerald-700" : sign === "−" ? "text-rose-700" : "text-slate-900"}`}>
                        {sign}{coins(t.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] ring-1 ring-slate-200/70">
                      <span className="font-medium text-slate-900">{t.fromName}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="font-medium text-slate-900">{t.toName}</span>
                    </div>
                    <dl className="grid grid-cols-2 gap-2.5">
                      <ListingField label="Sender after"><span className="tabular-nums text-slate-600">{t.fromBalanceAfter === null ? "Unlimited" : coins(t.fromBalanceAfter)}</span></ListingField>
                      <ListingField label="Receiver after"><span className="tabular-nums text-slate-900">{coins(t.toBalanceAfter)}</span></ListingField>
                      <ListingField label="Date & time" className="col-span-2"><span className="text-slate-600">{formatDateTime(t.timestamp)}</span></ListingField>
                      {t.note && <ListingField label="Note" className="col-span-2"><span className="text-slate-600">{t.note}</span></ListingField>}
                    </dl>
                  </ListingCard>
                );
              })}
            </div>
          }
        />
      )}
      <Pagination page={cur} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
    </Card>
  );
}
