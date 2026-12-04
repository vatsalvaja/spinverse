"use client";

import { useCallback, useState } from "react";
import { Copy, PlusCircle, Trash2, X } from "lucide-react";
import { AButton, AInput } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import type { RawClientRow } from "./_lib/bulkImportTypes";
import { createEmptyRow, cloneRow } from "./_lib/useBulkImport";

interface ManualEntryTableProps {
  rows: RawClientRow[];
  onChange: (rows: RawClientRow[]) => void;
}

export function ManualEntryTable({ rows, onChange }: ManualEntryTableProps) {
  const [clearConfirm, setClearConfirm] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const addRow = useCallback(() => {
    onChange([...rows, createEmptyRow()]);
  }, [rows, onChange]);

  const removeRow = useCallback(
    (rowNumber: number) => {
      onChange(rows.filter((r) => r.rowNumber !== rowNumber));
    },
    [rows, onChange],
  );

  const duplicateRow = useCallback(
    (row: RawClientRow) => {
      const idx = rows.findIndex((r) => r.rowNumber === row.rowNumber);
      const clone = cloneRow(row);
      clone.username = ""; // username must be unique — clear it in the clone
      const next = [...rows];
      next.splice(idx + 1, 0, clone);
      onChange(next);
    },
    [rows, onChange],
  );

  const updateField = useCallback(
    (rowNumber: number, field: keyof Omit<RawClientRow, "rowNumber">, value: string) => {
      onChange(rows.map((r) => (r.rowNumber === rowNumber ? { ...r, [field]: value } : r)));
    },
    [rows, onChange],
  );

  const clearAll = useCallback(() => {
    onChange([]);
    setClearConfirm(false);
  }, [onChange]);

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="text-sm font-medium text-slate-600">No rows yet. Click "Add row" to get started.</p>
        <AButton variant="primary" onClick={addRow}>
          <PlusCircle className="h-4 w-4" /> Add first row
        </AButton>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AButton onClick={addRow} size="sm">
            <PlusCircle className="h-3.5 w-3.5" /> Add row
          </AButton>
          <AButton
            onClick={() => setShowPasswords((s) => !s)}
            size="sm"
            variant="ghost"
            title={showPasswords ? "Hide passwords" : "Show passwords"}
          >
            {showPasswords ? "Hide passwords" : "Show passwords"}
          </AButton>
        </div>
        <AButton
          size="sm"
          variant="ghost"
          className="text-rose-600 hover:bg-rose-50"
          onClick={() => setClearConfirm(true)}
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear all
        </AButton>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70">
            <tr>
              <th className="w-10 px-3 py-2.5 text-left text-xs font-medium text-slate-500">#</th>
              <th className="min-w-[160px] px-3 py-2.5 text-left text-xs font-medium text-slate-500">
                Full Name <span className="text-rose-500">*</span>
              </th>
              <th className="min-w-[140px] px-3 py-2.5 text-left text-xs font-medium text-slate-500">
                Username <span className="text-rose-500">*</span>
              </th>
              <th className="min-w-[140px] px-3 py-2.5 text-left text-xs font-medium text-slate-500">
                Password <span className="text-rose-500">*</span>
              </th>
              <th className="min-w-[180px] px-3 py-2.5 text-left text-xs font-medium text-slate-500">
                Email <span className="text-slate-300">(optional)</span>
              </th>
              <th className="w-20 px-3 py-2.5 text-right text-xs font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.rowNumber} className="group hover:bg-slate-50/60">
                <td className="px-3 py-2 text-xs text-slate-400 tabular-nums">{row.rowNumber}</td>
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateField(row.rowNumber, "name", e.target.value)}
                    placeholder="Alice Johnson"
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 placeholder:text-slate-300 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-400/40"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    value={row.username}
                    onChange={(e) => updateField(row.rowNumber, "username", e.target.value)}
                    placeholder="alice_j"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm text-slate-800 placeholder:text-slate-300 placeholder:font-sans focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-400/40"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={row.password}
                    onChange={(e) => updateField(row.rowNumber, "password", e.target.value)}
                    placeholder="••••••"
                    autoComplete="new-password"
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 placeholder:text-slate-300 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-400/40"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="email"
                    value={row.email}
                    onChange={(e) => updateField(row.rowNumber, "email", e.target.value)}
                    placeholder="alice@example.com"
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 placeholder:text-slate-300 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-400/40"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      title="Duplicate row"
                      onClick={() => duplicateRow(row)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 opacity-0 transition group-hover:opacity-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Remove row"
                      onClick={() => removeRow(row.rowNumber)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 opacity-0 transition group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add row button below table */}
      <div className="flex justify-center">
        <AButton onClick={addRow} size="sm" variant="ghost">
          <PlusCircle className="h-3.5 w-3.5" /> Add another row
        </AButton>
      </div>

      {/* Clear confirm modal */}
      <Modal
        theme="light"
        size="sm"
        open={clearConfirm}
        onClose={() => setClearConfirm(false)}
        title="Clear all rows?"
        footer={
          <>
            <AButton onClick={() => setClearConfirm(false)}>Cancel</AButton>
            <AButton variant="danger" onClick={clearAll}>Clear all rows</AButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600">
          This will remove all {rows.length} rows you have entered. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
