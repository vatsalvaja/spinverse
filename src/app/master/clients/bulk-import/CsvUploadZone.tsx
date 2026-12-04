"use client";

import { useCallback, useRef } from "react";
import { Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { AButton } from "@/components/admin/ui";
import { parseCsvString, autoMapColumns, downloadTemplate } from "./_lib/bulkImportUtils";
import type { ColumnMapping } from "./_lib/bulkImportTypes";

interface CsvUploadZoneProps {
  csvFile: File | null;
  csvParseError: string | null;
  onFile: (
    file: File,
    headers: string[],
    rows: Record<string, string>[],
    mapping: ColumnMapping,
    error: string | null,
  ) => void;
  onRemove: () => void;
}

const MAX_FILE_MB = 10;

export function CsvUploadZone({ csvFile, csvParseError, onFile, onRemove }: CsvUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
        onFile(file, [], [], { name: null, username: null, password: null, email: null }, "Only CSV files are supported. Please upload a .csv file.");
        return;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        onFile(file, [], [], { name: null, username: null, password: null, email: null }, `File size exceeds the ${MAX_FILE_MB} MB limit.`);
        return;
      }
      try {
        const text = await file.text();
        const { headers, rows, parseError } = parseCsvString(text);
        const mapping = parseError ? { name: null, username: null, password: null, email: null } : autoMapColumns(headers);
        onFile(file, headers, rows, mapping, parseError);
      } catch {
        onFile(file, [], [], { name: null, username: null, password: null, email: null }, "Could not read the file. Please ensure it is a valid UTF-8 CSV.");
      }
    },
    [onFile],
  );

  const onInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) await processFile(file);
      // Reset so same file can be re-selected
      e.target.value = "";
    },
    [processFile],
  );

  const onDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (file) await processFile(file);
    },
    [processFile],
  );

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();

  const fmtBytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

  return (
    <div className="space-y-4">
      {/* Download template */}
      <div className="flex items-center justify-between rounded-lg border border-dashed border-gold-400/50 bg-gold-50/50 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-slate-800">Need the CSV template?</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Download a ready-to-fill template with the correct column names and example records.
          </p>
        </div>
        <AButton variant="ghost" size="sm" onClick={downloadTemplate}>
          <Download className="h-3.5 w-3.5" /> Download template
        </AButton>
      </div>

      {/* Upload area */}
      {!csvFile ? (
        <div
          className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 transition hover:border-slate-400 hover:bg-slate-50 cursor-pointer"
          onDrop={onDrop}
          onDragOver={onDragOver}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="Upload CSV file"
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Upload className="h-7 w-7" />
          </span>
          <div className="text-center">
            <p className="text-sm font-semibold text-slate-700">Drop your CSV file here, or click to browse</p>
            <p className="mt-1 text-xs text-slate-400">
              CSV files only · Max {MAX_FILE_MB} MB · UTF-8 encoding
            </p>
          </div>
          <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={onInputChange} />
        </div>
      ) : (
        <div
          className={`flex items-center gap-4 rounded-xl border p-4 ${csvParseError ? "border-rose-200 bg-rose-50" : "border-emerald-200 bg-emerald-50"}`}
        >
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${csvParseError ? "bg-rose-100 text-rose-600" : "bg-emerald-100 text-emerald-600"}`}>
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{csvFile.name}</p>
            <p className="text-xs text-slate-500">{fmtBytes(csvFile.size)}</p>
            {csvParseError && <p className="mt-1 text-xs text-rose-600">{csvParseError}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AButton size="sm" variant="ghost" onClick={() => inputRef.current?.click()}>
              Replace
            </AButton>
            <AButton size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={onRemove} aria-label="Remove file">
              <X className="h-3.5 w-3.5" />
            </AButton>
          </div>
          <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={onInputChange} />
        </div>
      )}

      {/* Instructions */}
      <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-500 space-y-1.5">
        <p className="font-medium text-slate-700 text-[13px]">CSV format requirements:</p>
        <ul className="list-disc list-inside space-y-1">
          <li><b>name</b> — Required. Full name (at least 2 characters).</li>
          <li><b>username</b> — Required. 3–24 characters: letters, numbers, dot, dash or underscore.</li>
          <li><b>password</b> — Required. At least 6 characters.</li>
          <li><b>email</b> — Optional. Must be a valid email if provided.</li>
          <li>Column order does not matter — headers are matched by name.</li>
          <li>Values with commas or quotes should be enclosed in double quotes.</li>
          <li>Empty rows are skipped automatically.</li>
        </ul>
      </div>
    </div>
  );
}
