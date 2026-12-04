"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { AButton, Badge, Card, Pagination, StatCard, Th } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { ValidatedClientRow } from "./_lib/bulkImportTypes";

interface PreviewPanelProps {
  rows: ValidatedClientRow[];
  totalSelectedForImport: number;
  onToggleSelect: (rowNumber: number) => void;
  onRemove: (rowNumber: number) => void;
  onEdit: (row: ValidatedClientRow) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onConfirm: () => void;
  onBack: () => void;
}

export function PreviewPanel({
  rows,
  totalSelectedForImport,
  onToggleSelect,
  onRemove,
  onEdit,
  onSelectAll,
  onDeselectAll,
  onConfirm,
  onBack,
}: PreviewPanelProps) {
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [confirmRemove, setConfirmRemove] = useState<ValidatedClientRow | null>(null);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = rows.slice((cur - 1) * pageSize, cur * pageSize);

  const selectedRows = useMemo(() => rows.filter((r) => r.selectedForImport), [rows]);
  const skippedRows = useMemo(() => rows.filter((r) => !r.selectedForImport), [rows]);

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Will be created"
          value={String(totalSelectedForImport)}
          icon={<CheckCircle2 />}
          hint="selected records"
        />
        <StatCard
          label="Will be skipped"
          value={String(rows.length - totalSelectedForImport)}
          icon={<AlertTriangle />}
          hint="deselected or ineligible"
        />
        <StatCard
          label="Total in batch"
          value={String(rows.length)}
          icon={<CheckCircle2 />}
          hint="records reviewed"
        />
      </div>

      {totalSelectedForImport === 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          No records are currently selected for import. Select at least one valid record to continue.
        </div>
      )}

      {/* Table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <p className="text-[15px] font-semibold text-slate-900">Pre-import Preview</p>
          <div className="flex items-center gap-2">
            <AButton size="sm" variant="ghost" onClick={onSelectAll}>Select valid</AButton>
            <AButton size="sm" variant="ghost" onClick={onDeselectAll}>Deselect all</AButton>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70">
              <tr>
                <Th>Import</Th>
                <Th>Row</Th>
                <Th>Name</Th>
                <Th>Username</Th>
                <Th>Email</Th>
                <Th>Eligibility</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => {
                const eligible = row.validationStatus === "valid";
                return (
                  <tr key={row.rowNumber} className={cn("hover:bg-slate-50/60", !eligible && "opacity-60")}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={row.selectedForImport}
                        disabled={!eligible}
                        onChange={() => onToggleSelect(row.rowNumber)}
                        className="h-4 w-4 rounded border-slate-300 disabled:opacity-30"
                      />
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-400">{row.rowNumber}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                    <td className="ad-mono px-4 py-3 text-[13px] text-slate-700">@{row.username}</td>
                    <td className="px-4 py-3 text-slate-500">{row.email || "—"}</td>
                    <td className="px-4 py-3">
                      {eligible ? (
                        row.selectedForImport ? (
                          <Badge tone="green">Will create</Badge>
                        ) : (
                          <Badge tone="slate">Deselected</Badge>
                        )
                      ) : row.validationStatus === "duplicate" ? (
                        <Badge tone="amber">Duplicate — skip</Badge>
                      ) : (
                        <Badge tone="red">Invalid — skip</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <AButton size="sm" variant="ghost" onClick={() => onEdit(row)} title="Edit">
                          <Pencil className="h-3.5 w-3.5" />
                        </AButton>
                        <AButton
                          size="sm"
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setConfirmRemove(row)}
                          title="Remove"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </AButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination page={cur} pageSize={pageSize} total={rows.length} onPage={setPage} />
      </Card>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AButton onClick={onBack}>← Back to validation</AButton>
        <AButton
          variant="primary"
          onClick={onConfirm}
          disabled={totalSelectedForImport === 0}
        >
          Confirm & import {totalSelectedForImport > 0 ? `${totalSelectedForImport} clients` : ""} →
        </AButton>
      </div>

      <Modal
        theme="light"
        size="sm"
        open={!!confirmRemove}
        onClose={() => setConfirmRemove(null)}
        title="Remove this row?"
        footer={
          <>
            <AButton onClick={() => setConfirmRemove(null)}>Cancel</AButton>
            <AButton
              variant="danger"
              onClick={() => { if (confirmRemove) onRemove(confirmRemove.rowNumber); setConfirmRemove(null); }}
            >
              Remove row
            </AButton>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Row {confirmRemove?.rowNumber} (<strong>{confirmRemove?.name || confirmRemove?.username}</strong>) will be removed.
        </p>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Confirm Step                                                         */
/* ------------------------------------------------------------------ */
interface ConfirmStepProps {
  totalRows: number;
  totalValid: number;
  totalSelectedForImport: number;
  totalDuplicate: number;
  totalInvalid: number;
  onConfirm: () => void;
  onBack: () => void;
  processing: boolean;
}

export function ConfirmStep({
  totalRows,
  totalValid,
  totalSelectedForImport,
  totalDuplicate,
  totalInvalid,
  onConfirm,
  onBack,
  processing,
}: ConfirmStepProps) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900">Confirm Bulk Client Creation</h2>
        <p className="mt-1 text-sm text-slate-500">Please review the import summary before proceeding.</p>

        <dl className="mt-6 divide-y divide-slate-100">
          {[
            { label: "Total records reviewed", value: totalRows },
            { label: "Valid records", value: totalValid },
            { label: "Records selected for creation", value: totalSelectedForImport, highlight: true },
            { label: "Duplicate records (skipped)", value: totalDuplicate },
            { label: "Invalid records (excluded)", value: totalInvalid },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-600">{item.label}</dt>
              <dd
                className={cn(
                  "text-sm font-semibold tabular-nums",
                  item.highlight ? "text-slate-900 text-base" : "text-slate-700",
                )}
              >
                {item.value.toLocaleString("en-US")}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>{totalSelectedForImport} client{totalSelectedForImport !== 1 ? "s" : ""} will be created.</strong> This action cannot be undone. Each client can be managed individually from My Clients after import.
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
          />
          <span className="text-sm text-slate-700">
            I confirm I want to create <strong>{totalSelectedForImport}</strong> client account{totalSelectedForImport !== 1 ? "s" : ""}.
          </span>
        </label>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <AButton onClick={onBack} disabled={processing}>← Back to preview</AButton>
        <AButton
          variant="primary"
          onClick={onConfirm}
          disabled={!confirmed || processing || totalSelectedForImport === 0}
        >
          {processing ? "Creating clients…" : `Create ${totalSelectedForImport} client${totalSelectedForImport !== 1 ? "s" : ""}`}
        </AButton>
      </div>
    </div>
  );
}
