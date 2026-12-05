/** All types used throughout the bulk client import workflow. */

export type ImportMethod = "csv" | "manual";

export type ImportStep =
  | "choose-method"
  | "add-data"
  | "validate"
  | "preview"
  | "confirm"
  | "processing"
  | "results";

/** Raw row coming from CSV or manual entry before any validation. */
export interface RawClientRow {
  /** 1-based row number in the original CSV (or index+1 for manual). */
  rowNumber: number;
  name: string;
  username: string;
  password: string;
  email: string;
}

export type RowValidationStatus = "valid" | "invalid" | "duplicate";
export type RowDuplicateKind = "within-import" | "existing-client" | null;

/** A row after validation has been run on it. */
export interface ValidatedClientRow extends RawClientRow {
  validationStatus: RowValidationStatus;
  errors: FieldErrors;
  duplicateKind: RowDuplicateKind;
  duplicateField?: string; // which field triggered the duplicate
  duplicateDetail?: string; // human-readable explanation
  /** Whether this row is selected for import (master can toggle). */
  selectedForImport: boolean;
}

export interface FieldErrors {
  name?: string;
  username?: string;
  password?: string;
  email?: string;
}

export type ImportResultStatus = "created" | "failed" | "skipped" | "duplicate";

export interface ImportResultRow {
  rowNumber: number;
  name: string;
  username: string;
  email: string;
  status: ImportResultStatus;
  message: string;
  /** The created Account ID, set when status === "created". */
  createdId?: string;
}

export interface ImportSession {
  id: string;
  masterId: string;
  method: ImportMethod;
  filename?: string;
  startedAt: string;
  finishedAt: string;
  totalRows: number;
  created: number;
  failed: number;
  skipped: number;
  results: ImportResultRow[];
}

export const IMPORT_HISTORY_KEY = "sv-bulk-import-history-v1";
export type ImportHistoryMap = Record<string, ImportSession[]>; // keyed by masterId

export const CSV_COLUMNS = ["name", "username", "password", "email"] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];
export const CSV_REQUIRED_COLUMNS: CsvColumn[] = ["name", "username", "password"];
export const CSV_OPTIONAL_COLUMNS: CsvColumn[] = ["email"];

export interface ColumnMapping {
  name: string | null;
  username: string | null;
  password: string | null;
  email: string | null;
}

/** Human-readable column labels for the CSV template header. */
export const CSV_COLUMN_LABELS: Record<CsvColumn, string> = {
  name: "name",
  username: "username",
  password: "password",
  email: "email",
};
