/**
 * Utility functions for the Bulk Client Import workflow.
 * No React here — pure logic only.
 */

import type { Account, AccessData } from "@/features/access/types";
import type {
  RawClientRow,
  ValidatedClientRow,
  FieldErrors,
  RowValidationStatus,
  RowDuplicateKind,
  ImportHistoryMap,
  ImportSession,
} from "./bulkImportTypes";
import { IMPORT_HISTORY_KEY } from "./bulkImportTypes";

/* ------------------------------------------------------------------ */
/* CSV PARSING                                                          */
/* ------------------------------------------------------------------ */

/**
 * Parse a CSV string into an array of objects keyed by header names.
 * Handles:
 *  - Quoted fields (may contain commas and newlines)
 *  - UTF-8 (browser reads the file as UTF-8 by default)
 *  - Trimming of leading/trailing whitespace
 *  - Empty rows (skipped)
 *  - Column names are lowercased + trimmed for matching
 */
export function parseCsvString(raw: string): {
  headers: string[];
  rows: Record<string, string>[];
  parseError: string | null;
} {
  const lines = splitCsvLines(raw);
  if (lines.length === 0) {
    return { headers: [], rows: [], parseError: "The CSV file is empty." };
  }

  const headers = parseCsvRow(lines[0]).map((h) => h.trim());
  if (headers.length === 0 || headers.every((h) => !h)) {
    return { headers: [], rows: [], parseError: "No column headers found in the CSV file." };
  }

  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvRow(lines[i]);
    // Skip truly empty rows
    if (cells.every((c) => !c.trim())) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h.toLowerCase()] = (cells[idx] ?? "").trim();
    });
    rows.push(obj);
  }

  return { headers, rows, parseError: null };
}

/** Split CSV text into lines, respecting quoted fields that span multiple lines. */
function splitCsvLines(text: string): string[] {
  const lines: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
        cur += ch;
      }
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      lines.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Parse a single CSV row into an array of values, handling quoted fields. */
function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

/* ------------------------------------------------------------------ */
/* COLUMN MAPPING                                                       */
/* ------------------------------------------------------------------ */

export interface ColumnMapping {
  name: string | null;
  username: string | null;
  password: string | null;
  email: string | null;
}

const ALIASES: Record<string, keyof ColumnMapping> = {
  name: "name",
  fullname: "name",
  "full name": "name",
  "full_name": "name",
  "client name": "name",
  "client_name": "name",
  display_name: "name",
  displayname: "name",

  username: "username",
  user_name: "username",
  login: "username",
  "user name": "username",
  handle: "username",

  password: "password",
  pass: "password",
  pwd: "password",

  email: "email",
  "e-mail": "email",
  "email address": "email",
  email_address: "email",
  mail: "email",
};

export function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = { name: null, username: null, password: null, email: null };
  for (const h of headers) {
    const lower = h.toLowerCase().trim();
    const field = ALIASES[lower];
    if (field && mapping[field] === null) {
      mapping[field] = h; // keep original case header as the mapping value
    }
  }
  return mapping;
}

/** Apply column mapping to raw parsed rows, producing RawClientRows. */
export function applyColumnMapping(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
): RawClientRow[] {
  return rows.map((row, idx) => ({
    rowNumber: idx + 1,
    name: mapping.name ? (row[mapping.name.toLowerCase()] ?? "") : "",
    username: mapping.username ? (row[mapping.username.toLowerCase()] ?? "") : "",
    password: mapping.password ? (row[mapping.password.toLowerCase()] ?? "") : "",
    email: mapping.email ? (row[mapping.email.toLowerCase()] ?? "") : "",
  }));
}

/* ------------------------------------------------------------------ */
/* VALIDATION                                                           */
/* ------------------------------------------------------------------ */

function validateRow(row: RawClientRow): FieldErrors {
  const errors: FieldErrors = {};
  const name = row.name.trim();
  const username = row.username.trim();
  const password = row.password;
  const email = row.email.trim();

  if (!name || name.length < 2) errors.name = "Name must be at least 2 characters.";
  if (!username) {
    errors.username = "Username is required.";
  } else if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(username)) {
    errors.username = "Username must be 3–24 characters: letters, numbers, dot, dash or underscore.";
  }
  if (!password || password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    errors.email = "Enter a valid email address or leave it empty.";
  }

  return errors;
}

export interface ValidationResult {
  rows: ValidatedClientRow[];
  totalValid: number;
  totalInvalid: number;
  totalDuplicate: number;
  totalSelectedForImport: number;
}

/** Full validation pass: field-level errors + duplicate detection (within-import and against existing). */
export function validateRows(raw: RawClientRow[], existingAccounts: Account[]): ValidationResult {
  const existingUsernames = new Set(existingAccounts.map((a) => a.username.toLowerCase()));

  // Build sets of usernames already seen in this import batch for within-import duplicate detection
  const seenUsernamesInBatch = new Map<string, number>(); // username_lower -> first rowNumber

  // First pass: collect all lowercase usernames in the batch
  for (const r of raw) {
    const uLower = r.username.trim().toLowerCase();
    if (uLower && !seenUsernamesInBatch.has(uLower)) {
      seenUsernamesInBatch.set(uLower, r.rowNumber);
    }
  }

  // Track duplicates already claimed (so second occurrence is tagged, not the first)
  const claimedUsernames = new Set<string>();

  const rows: ValidatedClientRow[] = raw.map((r) => {
    const errors = validateRow(r);
    const hasErrors = Object.keys(errors).length > 0;

    const uLower = r.username.trim().toLowerCase();
    let duplicateKind: RowDuplicateKind = null;
    let duplicateField: string | undefined;
    let duplicateDetail: string | undefined;

    if (!hasErrors && uLower) {
      // Check against existing clients first
      if (existingUsernames.has(uLower)) {
        duplicateKind = "existing-client";
        duplicateField = "username";
        duplicateDetail = `Username @${r.username.trim()} already exists in your client list.`;
      } else {
        // Check within-import batch (second occurrence is duplicate)
        const firstRow = seenUsernamesInBatch.get(uLower);
        if (firstRow !== undefined && firstRow !== r.rowNumber && claimedUsernames.has(uLower)) {
          duplicateKind = "within-import";
          duplicateField = "username";
          duplicateDetail = `Username @${r.username.trim()} already appears in row ${firstRow} of this import.`;
        }
      }
    }

    // Mark as claimed so subsequent rows with same username get flagged
    if (uLower && !claimedUsernames.has(uLower) && duplicateKind !== "within-import") {
      claimedUsernames.add(uLower);
    }

    const validationStatus: RowValidationStatus = hasErrors
      ? "invalid"
      : duplicateKind !== null
      ? "duplicate"
      : "valid";

    return {
      ...r,
      name: r.name.trim(),
      username: r.username.trim(),
      email: r.email.trim(),
      validationStatus,
      errors,
      duplicateKind,
      duplicateField,
      duplicateDetail,
      selectedForImport: validationStatus === "valid", // only valid rows are selected by default
    };
  });

  const totalValid = rows.filter((r) => r.validationStatus === "valid").length;
  const totalInvalid = rows.filter((r) => r.validationStatus === "invalid").length;
  const totalDuplicate = rows.filter((r) => r.validationStatus === "duplicate").length;
  const totalSelectedForImport = rows.filter((r) => r.selectedForImport).length;

  return { rows, totalValid, totalInvalid, totalDuplicate, totalSelectedForImport };
}

/* ------------------------------------------------------------------ */
/* CSV DOWNLOAD                                                         */
/* ------------------------------------------------------------------ */

export function escapeCsvCell(v: string | number | null | undefined): string {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsvString(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  return lines.join("\r\n");
}

export function downloadCsvString(filename: string, content: string): void {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadTemplate(): void {
  const headers = ["name", "username", "password", "email"];
  const rows = [
    ["Alice Johnson", "alice_j", "Password1", "alice@example.com"],
    ["Bob Smith", "bobsmith", "Password2", ""], // email optional
  ];
  const content = buildCsvString(headers, rows);
  downloadCsvString("spinverse_bulk_client_template.csv", content);
}

/* ------------------------------------------------------------------ */
/* IMPORT HISTORY STORAGE                                               */
/* ------------------------------------------------------------------ */

export function readImportHistory(): ImportHistoryMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(IMPORT_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ImportHistoryMap) : {};
  } catch {
    return {};
  }
}

export function saveImportHistory(map: ImportHistoryMap): void {
  try {
    localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(map));
  } catch {}
}

export function appendImportSession(masterId: string, session: ImportSession): void {
  const map = readImportHistory();
  const existing = map[masterId] ?? [];
  map[masterId] = [session, ...existing]; // newest first
  saveImportHistory(map);
}

export function getImportHistoryForMaster(masterId: string): ImportSession[] {
  const map = readImportHistory();
  return map[masterId] ?? [];
}

/** Generate a unique import session ID. */
export function generateImportId(): string {
  return `IMP-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

/* ------------------------------------------------------------------ */
/* CLIENT ID GENERATION (mirrors AccessProvider logic)                  */
/* ------------------------------------------------------------------ */

export function nextClientId(existingAccounts: Account[]): string {
  const max = existingAccounts
    .filter((a) => a.role === "client")
    .reduce((m, a) => Math.max(m, Number(a.id.replace(/\D/g, "")) || 0), 1000);
  return `C-${max + 1}`;
}

/* ------------------------------------------------------------------ */
/* MISC HELPERS                                                          */
/* ------------------------------------------------------------------ */

export function plural(n: number, word: string, plural = `${word}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? word : plural}`;
}
