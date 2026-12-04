"use client";

import { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Download, Eye, Pencil, Trash2 } from "lucide-react";
import { AButton, ASelect, Badge, Card, Pagination, StatCard, Th } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { ValidatedClientRow, RowValidationStatus } from "./_lib/bulkImportTypes";
import { plural } from "./_lib/bulkImportUtils";

type FilterStatus = "all" | RowValidationStatus;

interface ValidationPanelProps {
  rows: ValidatedClientRow[];
  totalValid: number;
  totalInvalid: number;
  totalDuplicate: number;
  totalSelectedForImport: number;
  onToggleSelect: (rowNumber: number) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onRemove: (rowNumber: number) => void;
  onEdit: (row: ValidatedClientRow) => void;
  onDownloadReport: () => void;
  onNext: () => void;
  onBack: () => void;
}

export function ValidationPanel({
  rows,
  totalValid,
  totalInvalid,
  totalDuplicate,
  totalSelectedForImport,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onRemove,
  onEdit,
  onDownloadReport,
  onNext,
  onBack,
}: ValidationPanelProps) {
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [confirmRemove, setConfirmRemove] = useState<ValidatedClientRow | null>(null);

  const filtered = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((r) => r.validationStatus === filter);
  }, [rows, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = filtered.slice((cur - 1) * pageSize, cur * pageSize);

  const totalRows = rows.length;

  const statusIcon = (s: RowValidationStatus) => {
    if (s === "valid") return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    if (s === "invalid") return <AlertCircle className="h-4 w-4 text-rose-500" />;
    return <AlertTriangle className="h-4 w-4 text-amber-500" />;
  };

  const statusBadge = (s: RowValidationStatus) => {
    if (s === "valid") return <Badge tone="green">Valid</Badge>;
    if (s === "invalid") return <Badge tone="red">Invalid</Badge>;
    return <Badge tone="amber">Duplicate</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Records"
          value={String(totalRows)}
          icon={<Eye />}
          hint="in this import"
        />
        <StatCard
          label="Valid Records"
          value={String(totalValid)}
          icon={<CheckCircle2 />}
          hint="ready to import"
        />
        <StatCard
          label="Invalid Records"
          value={String(totalInvalid)}
          icon={<AlertCircle />}
          hint="have field errors"
        />
        <StatCard
          label="Duplicates"
          value={String(totalDuplicate)}
          icon={<AlertTriangle />}
          hint="will be skipped by default"
        />
      </div>

      {totalInvalid > 0 && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <strong>{totalInvalid} records</strong> have validation errors and cannot be imported. Review them below, edit to fix, or remove them from this batch.
        </div>
      )}
      {totalDuplicate > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <strong>{totalDuplicate} records</strong> are duplicates. They are excluded from import by default. You can review and remove them, or they will be skipped.
        </div>
      )}

      {/* Filters and table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex items-center gap-2 flex-wrap">
            {(["all", "valid", "invalid", "duplicate"] as FilterStatus[]).map((f) => {
              const count = f === "all" ? totalRows : f === "valid" ? totalValid : f === "invalid" ? totalInvalid : totalDuplicate;
              return (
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
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)} ({count})
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <AButton size="sm" variant="ghost" onClick={onSelectAll}>Select valid</AButton>
            <AButton size="sm" variant="ghost" onClick={onDeselectAll}>Deselect all</AButton>
            <AButton size="sm" variant="ghost" onClick={onDownloadReport}>
              <Download className="h-3.5 w-3.5" /> Report
            </AButton>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70">
              <tr>
                <Th>Import</Th>
                <Th>Row</Th>
                <Th>Name</Th>
                <Th>Username</Th>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Validation / Duplicate Info</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => {
                const errMsg =
                  row.validationStatus === "invalid"
                    ? Object.values(row.errors).join("; ")
                    : row.validationStatus === "duplicate"
                    ? row.duplicateDetail
                    : "";
                return (
                  <tr
                    key={row.rowNumber}
                    className={cn(
                      "hover:bg-slate-50/60",
                      row.validationStatus === "invalid" && "bg-rose-50/30",
                      row.validationStatus === "duplicate" && "bg-amber-50/30",
                    )}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={row.selectedForImport}
                        disabled={row.validationStatus !== "valid"}
                        onChange={() => onToggleSelect(row.rowNumber)}
                        className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-gold-500 disabled:opacity-30"
                        title={row.validationStatus !== "valid" ? "Only valid records can be imported" : ""}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-400">{row.rowNumber}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{row.name || <span className="italic text-slate-300">empty</span>}</td>
                    <td className="ad-mono px-4 py-3 text-[13px] text-slate-700">{row.username || <span className="italic font-sans text-slate-300">empty</span>}</td>
                    <td className="px-4 py-3 text-slate-500">{row.email || <span className="text-slate-300">—</span>}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {statusIcon(row.validationStatus)}
                        {statusBadge(row.validationStatus)}
                      </div>
                    </td>
                    <td className="max-w-[280px] px-4 py-3 text-xs text-slate-500">
                      {errMsg ? <span className={row.validationStatus === "invalid" ? "text-rose-600" : "text-amber-600"}>{errMsg}</span> : <span className="text-emerald-600">Ready to import</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <AButton size="sm" variant="ghost" onClick={() => onEdit(row)} title="Edit row">
                          <Pencil className="h-3.5 w-3.5" />
                        </AButton>
                        <AButton
                          size="sm"
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setConfirmRemove(row)}
                          title="Remove row"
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

        <Pagination
          page={cur}
          pageSize={pageSize}
          total={filtered.length}
          onPage={setPage}
        />
      </Card>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AButton onClick={onBack}>← Back</AButton>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">
            <strong className="text-slate-900">{totalSelectedForImport}</strong> of {totalRows} selected for import
          </span>
          <AButton
            variant="primary"
            onClick={onNext}
            disabled={totalSelectedForImport === 0}
            title={totalSelectedForImport === 0 ? "Select at least one valid record to continue" : ""}
          >
            Preview →
          </AButton>
        </div>
      </div>

      {/* Remove confirm */}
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
          Row {confirmRemove?.rowNumber} (<strong>{confirmRemove?.name || confirmRemove?.username}</strong>) will be removed from this import batch.
        </p>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Inline edit modal                                                    */
/* ------------------------------------------------------------------ */
interface EditRowModalProps {
  row: ValidatedClientRow | null;
  onSave: (rowNumber: number, patch: { name: string; username: string; password: string; email: string }) => void;
  onClose: () => void;
}

export function EditRowModal({ row, onSave, onClose }: EditRowModalProps) {
  const [form, setForm] = useState({ name: "", username: "", password: "", email: "" });
  const [showPass, setShowPass] = useState(false);

  // Sync when row changes
  useMemo(() => {
    if (row) setForm({ name: row.name, username: row.username, password: row.password, email: row.email });
  }, [row]);

  const save = () => {
    if (!row) return;
    onSave(row.rowNumber, form);
    onClose();
  };

  return (
    <Modal
      theme="light"
      open={!!row}
      onClose={onClose}
      title={`Edit row ${row?.rowNumber}`}
      description="Fix the data and click Save. The row will be re-validated."
      footer={
        <>
          <AButton onClick={onClose}>Cancel</AButton>
          <AButton variant="primary" onClick={save}>Save changes</AButton>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-600">
            Full name <span className="text-rose-500">*</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-600">
          Username <span className="text-rose-500">*</span>
          <input
            type="text"
            value={form.username}
            onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
            autoCapitalize="none"
            spellCheck={false}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-800 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
          />
        </label>
        <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-600">
          Password <span className="text-rose-500">*</span>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              autoComplete="new-password"
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 pr-16 text-sm text-slate-800 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700"
            >
              {showPass ? "Hide" : "Show"}
            </button>
          </div>
        </label>
        <div className="sm:col-span-2">
          <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-600">
            Email <span className="text-xs font-normal text-slate-400">(optional)</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
            />
          </label>
        </div>
      </div>
    </Modal>
  );
}
