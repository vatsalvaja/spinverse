"use client";

import { ASelect, Badge } from "@/components/admin/ui";
import type { ColumnMapping } from "./_lib/bulkImportTypes";

interface ColumnMapperProps {
  csvHeaders: string[];
  mapping: ColumnMapping;
  onChange: (m: ColumnMapping) => void;
  sampleRows: Record<string, string>[];
}

const FIELDS: { key: keyof ColumnMapping; label: string; required: boolean }[] = [
  { key: "name", label: "Full Name", required: true },
  { key: "username", label: "Username", required: true },
  { key: "password", label: "Password", required: true },
  { key: "email", label: "Email", required: false },
];

export function ColumnMapper({ csvHeaders, mapping, onChange, sampleRows }: ColumnMapperProps) {
  const unmapped = FIELDS.filter((f) => mapping[f.key] === null && f.required);
  const allRequiredMapped = unmapped.length === 0;

  const setField = (field: keyof ColumnMapping, value: string) => {
    onChange({ ...mapping, [field]: value === "" ? null : value });
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-[15px] font-semibold text-slate-900">Map CSV Columns</h3>
        <p className="mt-0.5 text-sm text-slate-500">
          We auto-detected {csvHeaders.length} column{csvHeaders.length !== 1 ? "s" : ""}. Verify or adjust the mapping below.
        </p>
      </div>

      {!allRequiredMapped && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Please map all required fields before continuing: {unmapped.map((f) => f.label).join(", ")}.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <ASelect
              label={`${field.label}${field.required ? " *" : " (optional)"}`}
              value={mapping[field.key] ?? ""}
              onChange={(e) => setField(field.key, e.target.value)}
            >
              <option value="">— not mapped —</option>
              {csvHeaders.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </ASelect>
            {mapping[field.key] && sampleRows.length > 0 && (
              <p className="text-[11px] text-slate-400">
                Sample: <span className="font-medium text-slate-600">{sampleRows[0][mapping[field.key]!.toLowerCase()] || "—"}</span>
              </p>
            )}
            {!mapping[field.key] && field.required && (
              <span className="text-xs text-rose-500">Required — please select a column</span>
            )}
          </div>
        ))}
      </div>

      {/* Sample data preview */}
      {sampleRows.length > 0 && allRequiredMapped && (
        <div className="rounded-lg border border-slate-200 bg-slate-50">
          <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sample rows preview (first {Math.min(3, sampleRows.length)} rows)
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[400px] text-xs">
              <thead className="border-b border-slate-100 bg-white">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-slate-500">Name</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-500">Username</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-500">Password</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-500">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sampleRows.slice(0, 3).map((row, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 text-slate-700">{(mapping.name && row[mapping.name.toLowerCase()]) || <span className="italic text-slate-300">—</span>}</td>
                    <td className="ad-mono px-3 py-2 text-slate-700">{(mapping.username && row[mapping.username.toLowerCase()]) || <span className="italic font-sans text-slate-300">—</span>}</td>
                    <td className="px-3 py-2 text-slate-400">••••••</td>
                    <td className="px-3 py-2 text-slate-500">{(mapping.email && row[mapping.email.toLowerCase()]) || <span className="text-slate-300">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Unrecognized columns */}
      {(() => {
        const mapped = new Set(Object.values(mapping).filter(Boolean) as string[]);
        const unrecognized = csvHeaders.filter((h) => !mapped.has(h));
        if (unrecognized.length === 0) return null;
        return (
          <div className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Unrecognized / unmapped CSV columns (will be ignored):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {unrecognized.map((h) => <Badge key={h} tone="slate">{h}</Badge>)}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
