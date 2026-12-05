"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Account } from "@/features/access/types";
import type {
  ImportMethod,
  ImportStep,
  RawClientRow,
  ValidatedClientRow,
  ImportResultRow,
  ImportSession,
  ColumnMapping,
} from "./bulkImportTypes";
import {
  validateRows,
  appendImportSession,
  generateImportId,
  buildCsvString,
  downloadCsvString,
} from "./bulkImportUtils";

interface UseBulkImportOptions {
  masterId: string;
  existingClients: Account[];
  createClient: (input: { name: string; username: string; password: string; email: string }) => { ok: boolean; error?: string };
}

interface UseBulkImportReturn {
  step: ImportStep;
  method: ImportMethod;
  setMethod: (m: ImportMethod) => void;

  // Raw data
  manualRows: RawClientRow[];
  setManualRows: (rows: RawClientRow[]) => void;

  csvFile: File | null;
  setCsvFile: (f: File | null) => void;
  csvHeaders: string[];
  setCsvHeaders: (h: string[]) => void;
  csvRawRows: Record<string, string>[];
  setCsvRawRows: (r: Record<string, string>[]) => void;
  columnMapping: ColumnMapping;
  setColumnMapping: (m: ColumnMapping) => void;
  csvParseError: string | null;
  setCsvParseError: (e: string | null) => void;

  // Validated data
  validatedRows: ValidatedClientRow[];
  totalValid: number;
  totalInvalid: number;
  totalDuplicate: number;
  totalSelectedForImport: number;

  // Actions
  goToStep: (s: ImportStep) => void;
  runValidation: () => void;
  toggleRowSelection: (rowNumber: number) => void;
  selectAll: () => void;
  deselectAll: () => void;
  removeRow: (rowNumber: number) => void;
  updateValidatedRow: (rowNumber: number, patch: Partial<RawClientRow>) => void;

  // Processing
  processing: boolean;
  processed: number;
  processTotal: number;
  results: ImportResultRow[];
  lastSession: ImportSession | null;
  runImport: () => Promise<void>;

  // Downloads
  downloadValidationReport: () => void;
  downloadFailedRecords: () => void;
  downloadFullReport: () => void;

  // Reset
  startFresh: () => void;
}

/** Generates a unique row number counter across the session. */
let _rowCounter = 1;
const nextRowNum = () => _rowCounter++;

export function useBulkImport({
  masterId,
  existingClients,
  createClient,
}: UseBulkImportOptions): UseBulkImportReturn {
  const [step, setStep] = useState<ImportStep>("choose-method");
  const [method, setMethod] = useState<ImportMethod>("csv");

  const [manualRows, setManualRows] = useState<RawClientRow[]>([]);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRawRows, setCsvRawRows] = useState<Record<string, string>[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({
    name: null, username: null, password: null, email: null,
  });
  const [csvParseError, setCsvParseError] = useState<string | null>(null);

  const [validatedRows, setValidatedRows] = useState<ValidatedClientRow[]>([]);
  const [totalValid, setTotalValid] = useState(0);
  const [totalInvalid, setTotalInvalid] = useState(0);
  const [totalDuplicate, setTotalDuplicate] = useState(0);
  const [totalSelectedForImport, setTotalSelectedForImport] = useState(0);

  const [processing, setProcessing] = useState(false);
  const [processed, setProcessed] = useState(0);
  const [processTotal, setProcessTotal] = useState(0);
  const [results, setResults] = useState<ImportResultRow[]>([]);
  const [lastSession, setLastSession] = useState<ImportSession | null>(null);

  // Keep ref for import dedup: track IDs that were already created this session
  const createdUsernamesThisSession = useRef(new Set<string>());

  const goToStep = useCallback((s: ImportStep) => setStep(s), []);

  const runValidation = useCallback(() => {
    // Build raw rows from whichever method is active
    let raw: RawClientRow[] = [];
    if (method === "manual") {
      raw = manualRows;
    } else {
      // Apply column mapping to csvRawRows
      const { name, username, password, email } = columnMapping;
      raw = csvRawRows.map((row, idx) => ({
        rowNumber: idx + 1,
        name: name ? (row[name.toLowerCase()] ?? "") : "",
        username: username ? (row[username.toLowerCase()] ?? "") : "",
        password: password ? (row[password.toLowerCase()] ?? "") : "",
        email: email ? (row[email.toLowerCase()] ?? "") : "",
      }));
    }

    const result = validateRows(raw, existingClients);
    setValidatedRows(result.rows);
    setTotalValid(result.totalValid);
    setTotalInvalid(result.totalInvalid);
    setTotalDuplicate(result.totalDuplicate);
    setTotalSelectedForImport(result.totalSelectedForImport);
    setStep("validate");
  }, [method, manualRows, csvRawRows, columnMapping, existingClients]);

  // Recompute totalSelectedForImport whenever validatedRows change
  useEffect(() => {
    setTotalSelectedForImport(validatedRows.filter((r) => r.selectedForImport).length);
  }, [validatedRows]);

  const toggleRowSelection = useCallback((rowNumber: number) => {
    setValidatedRows((prev) =>
      prev.map((r) =>
        r.rowNumber === rowNumber
          ? { ...r, selectedForImport: !r.selectedForImport }
          : r,
      ),
    );
  }, []);

  const selectAll = useCallback(() => {
    setValidatedRows((prev) =>
      prev.map((r) =>
        r.validationStatus === "valid" ? { ...r, selectedForImport: true } : r,
      ),
    );
  }, []);

  const deselectAll = useCallback(() => {
    setValidatedRows((prev) => prev.map((r) => ({ ...r, selectedForImport: false })));
  }, []);

  const removeRow = useCallback((rowNumber: number) => {
    setValidatedRows((prev) => prev.filter((r) => r.rowNumber !== rowNumber));
  }, []);

  const updateValidatedRow = useCallback((rowNumber: number, patch: Partial<RawClientRow>) => {
    setValidatedRows((prev) => {
      const updated = prev.map((r) => {
        if (r.rowNumber !== rowNumber) return r;
        const merged: RawClientRow = {
          rowNumber: r.rowNumber,
          name: patch.name ?? r.name,
          username: patch.username ?? r.username,
          password: patch.password ?? r.password,
          email: patch.email ?? r.email,
        };
        // Re-validate just this row (simplified — no cross-row duplicate check here)
        const { rows } = validateRows([merged], existingClients);
        const revalidated = rows[0];
        // Keep selectedForImport intent unless it became duplicate/invalid
        return {
          ...revalidated,
          selectedForImport: revalidated.validationStatus === "valid" ? true : false,
        };
      });
      return updated;
    });
  }, [existingClients]);

  const runImport = useCallback(async () => {
    if (processing) return;
    const toImport = validatedRows.filter((r) => r.selectedForImport && r.validationStatus === "valid");
    if (toImport.length === 0) return;

    setProcessing(true);
    setProcessTotal(toImport.length);
    setProcessed(0);
    setResults([]);
    createdUsernamesThisSession.current = new Set();

    const startedAt = new Date().toISOString();
    const importResults: ImportResultRow[] = [];

    const BATCH_SIZE = 10;
    for (let i = 0; i < toImport.length; i += BATCH_SIZE) {
      const batch = toImport.slice(i, i + BATCH_SIZE);
      for (const row of batch) {
        const usernameLower = row.username.toLowerCase();
        // Skip if already created this session (double-submit protection)
        if (createdUsernamesThisSession.current.has(usernameLower)) {
          importResults.push({
            rowNumber: row.rowNumber,
            name: row.name,
            username: row.username,
            email: row.email,
            status: "skipped",
            message: "Already created in this import session.",
          });
          setProcessed((p) => p + 1);
          continue;
        }

        const res = createClient({
          name: row.name,
          username: row.username,
          password: row.password,
          email: row.email,
        });

        if (res.ok) {
          createdUsernamesThisSession.current.add(usernameLower);
          importResults.push({
            rowNumber: row.rowNumber,
            name: row.name,
            username: row.username,
            email: row.email,
            status: "created",
            message: "Client created successfully.",
          });
        } else {
          importResults.push({
            rowNumber: row.rowNumber,
            name: row.name,
            username: row.username,
            email: row.email,
            status: "failed",
            message: res.error ?? "Unknown error.",
          });
        }
        setProcessed((p) => p + 1);
      }
      // Yield to the browser between batches for responsiveness
      await new Promise((r) => setTimeout(r, 0));
    }

    // Also record skipped duplicates/invalid in results
    const skippedRows = validatedRows.filter(
      (r) => !r.selectedForImport || r.validationStatus !== "valid",
    );
    for (const row of skippedRows) {
      importResults.push({
        rowNumber: row.rowNumber,
        name: row.name,
        username: row.username,
        email: row.email,
        status: row.validationStatus === "duplicate" ? "duplicate" : "skipped",
        message:
          row.validationStatus === "duplicate"
            ? row.duplicateDetail ?? "Duplicate record."
            : row.validationStatus === "invalid"
            ? Object.values(row.errors).join(" ")
            : "Not selected for import.",
      });
    }

    importResults.sort((a, b) => a.rowNumber - b.rowNumber);

    const finishedAt = new Date().toISOString();
    const created = importResults.filter((r) => r.status === "created").length;
    const failed = importResults.filter((r) => r.status === "failed").length;
    const skipped = importResults.filter((r) => r.status === "skipped" || r.status === "duplicate").length;

    const session: ImportSession = {
      id: generateImportId(),
      masterId,
      method,
      filename: csvFile?.name,
      startedAt,
      finishedAt,
      totalRows: validatedRows.length,
      created,
      failed,
      skipped,
      results: importResults,
    };

    appendImportSession(masterId, session);
    setResults(importResults);
    setLastSession(session);
    setProcessing(false);
    setStep("results");
  }, [processing, validatedRows, createClient, masterId, method, csvFile]);

  const downloadValidationReport = useCallback(() => {
    const headers = ["Row", "Name", "Username", "Email", "Status", "Errors"];
    const rows = validatedRows.map((r) => [
      r.rowNumber,
      r.name,
      r.username,
      r.email,
      r.validationStatus,
      r.validationStatus === "invalid"
        ? Object.values(r.errors).join("; ")
        : r.duplicateDetail ?? "",
    ]);
    downloadCsvString("validation_report.csv", buildCsvString(headers, rows));
  }, [validatedRows]);

  const downloadFailedRecords = useCallback(() => {
    const failed = results.filter((r) => r.status === "failed");
    const headers = ["Row", "Name", "Username", "Email", "Error"];
    const rows = failed.map((r) => [r.rowNumber, r.name, r.username, r.email, r.message]);
    downloadCsvString("failed_records.csv", buildCsvString(headers, rows));
  }, [results]);

  const downloadFullReport = useCallback(() => {
    const headers = ["Row", "Name", "Username", "Email", "Status", "Message"];
    const rows = results.map((r) => [r.rowNumber, r.name, r.username, r.email, r.status, r.message]);
    downloadCsvString("import_report.csv", buildCsvString(headers, rows));
  }, [results]);

  const startFresh = useCallback(() => {
    setStep("choose-method");
    setMethod("csv");
    setManualRows([]);
    setCsvFile(null);
    setCsvHeaders([]);
    setCsvRawRows([]);
    setColumnMapping({ name: null, username: null, password: null, email: null });
    setCsvParseError(null);
    setValidatedRows([]);
    setTotalValid(0);
    setTotalInvalid(0);
    setTotalDuplicate(0);
    setTotalSelectedForImport(0);
    setProcessing(false);
    setProcessed(0);
    setProcessTotal(0);
    setResults([]);
    setLastSession(null);
    createdUsernamesThisSession.current = new Set();
    _rowCounter = 1;
  }, []);

  return {
    step, method, setMethod,
    manualRows, setManualRows,
    csvFile, setCsvFile,
    csvHeaders, setCsvHeaders,
    csvRawRows, setCsvRawRows,
    columnMapping, setColumnMapping,
    csvParseError, setCsvParseError,
    validatedRows, totalValid, totalInvalid, totalDuplicate, totalSelectedForImport,
    goToStep, runValidation,
    toggleRowSelection, selectAll, deselectAll, removeRow, updateValidatedRow,
    processing, processed, processTotal, results, lastSession,
    runImport,
    downloadValidationReport, downloadFailedRecords, downloadFullReport,
    startFresh,
  };
}

/** Create an empty manual row with a stable unique row number. */
export function createEmptyRow(): RawClientRow {
  return { rowNumber: nextRowNum(), name: "", username: "", password: "", email: "" };
}

/** Clone a manual row with a new unique row number. */
export function cloneRow(row: RawClientRow): RawClientRow {
  return { ...row, rowNumber: nextRowNum() };
}
