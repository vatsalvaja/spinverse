"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, History, PencilLine, Upload } from "lucide-react";
import { AButton, Card, CardHeader, PageHeader } from "@/components/admin/ui";
import { useToast } from "@/components/ui/toast";
import { useAccess } from "@/features/access/AccessProvider";
import { clientsOf } from "@/features/access/selectors";

import { StepIndicator } from "./StepIndicator";
import { CsvUploadZone } from "./CsvUploadZone";
import { ColumnMapper } from "./ColumnMapper";
import { ManualEntryTable } from "./ManualEntryTable";
import { ValidationPanel, EditRowModal } from "./ValidationPanel";
import { PreviewPanel, ConfirmStep } from "./PreviewAndConfirm";
import { ImportResults, ProcessingStep } from "./ImportResults";
import { ImportHistoryPanel } from "./ImportHistoryPanel";
import { useBulkImport, createEmptyRow } from "./_lib/useBulkImport";
import type { ValidatedClientRow, ColumnMapping } from "./_lib/bulkImportTypes";
import { cn } from "@/lib/utils";

type ViewMode = "wizard" | "history";

export default function BulkImportPage() {
  const { data, current, createClient } = useAccess();
  const toast = useToast();
  const [view, setView] = useState<ViewMode>("wizard");
  const [historyKey, setHistoryKey] = useState(0);
  const [editRow, setEditRow] = useState<ValidatedClientRow | null>(null);

  const me = current?.role === "master" ? current : null;
  const existingClients = me ? clientsOf(data, me.id) : [];

  const bulk = useBulkImport({
    masterId: me?.id ?? "",
    existingClients,
    createClient,
  });

  if (!me) return null;

  const {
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
  } = bulk;

  /* ------------------------------------------------------------------ */
  /* Step 1: Choose Method                                                */
  /* ------------------------------------------------------------------ */
  const StepChooseMethod = () => (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMethod("csv")}
          className={cn(
            "flex flex-col items-start gap-3 rounded-xl border-2 p-5 text-left transition",
            method === "csv"
              ? "border-slate-900 bg-slate-50"
              : "border-slate-200 hover:border-slate-300",
          )}
        >
          <span className={cn("flex h-10 w-10 items-center justify-center rounded-lg", method === "csv" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500")}>
            <Upload className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-slate-900">CSV File Import</p>
            <p className="mt-0.5 text-sm text-slate-500">
              Upload a spreadsheet with multiple client records. Best for large batches.
            </p>
          </div>
          {method === "csv" && (
            <span className="mt-auto rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">Selected</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMethod("manual")}
          className={cn(
            "flex flex-col items-start gap-3 rounded-xl border-2 p-5 text-left transition",
            method === "manual"
              ? "border-slate-900 bg-slate-50"
              : "border-slate-200 hover:border-slate-300",
          )}
        >
          <span className={cn("flex h-10 w-10 items-center justify-center rounded-lg", method === "manual" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500")}>
            <PencilLine className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-slate-900">Manual Bulk Entry</p>
            <p className="mt-0.5 text-sm text-slate-500">
              Type multiple client details directly into an editable table. Best for small batches.
            </p>
          </div>
          {method === "manual" && (
            <span className="mt-auto rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">Selected</span>
          )}
        </button>
      </div>

      <div className="flex justify-end">
        <AButton
          variant="primary"
          onClick={() => {
            if (method === "manual" && manualRows.length === 0) {
              setManualRows([createEmptyRow()]);
            }
            goToStep("add-data");
          }}
        >
          Continue →
        </AButton>
      </div>
    </div>
  );

  /* ------------------------------------------------------------------ */
  /* Step 2: Add Data                                                     */
  /* ------------------------------------------------------------------ */
  const isColumnsMapped =
    columnMapping.name !== null &&
    columnMapping.username !== null &&
    columnMapping.password !== null;

  const canProceedFromAddData =
    method === "manual"
      ? manualRows.length > 0
      : csvFile !== null && !csvParseError && csvRawRows.length > 0 && isColumnsMapped;

  const StepAddData = () => (
    <div className="space-y-6">
      {method === "csv" ? (
        <>
          <CsvUploadZone
            csvFile={csvFile}
            csvParseError={csvParseError}
            onFile={(file, headers, rows, mapping, error) => {
              setCsvFile(file);
              setCsvHeaders(headers);
              setCsvRawRows(rows);
              setColumnMapping(mapping);
              setCsvParseError(error);
            }}
            onRemove={() => {
              setCsvFile(null);
              setCsvHeaders([]);
              setCsvRawRows([]);
              setColumnMapping({ name: null, username: null, password: null, email: null });
              setCsvParseError(null);
            }}
          />

          {csvFile && !csvParseError && csvHeaders.length > 0 && (
            <Card>
              <CardHeader
                title="Column Mapping"
                description={`${csvRawRows.length} data rows detected in your CSV.`}
              />
              <div className="p-5">
                <ColumnMapper
                  csvHeaders={csvHeaders}
                  mapping={columnMapping}
                  onChange={setColumnMapping}
                  sampleRows={csvRawRows}
                />
              </div>
            </Card>
          )}
        </>
      ) : (
        <ManualEntryTable rows={manualRows} onChange={setManualRows} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <AButton onClick={() => goToStep("choose-method")}>← Back</AButton>
        <div className="flex items-center gap-3">
          {method === "csv" && csvRawRows.length > 0 && !csvParseError && (
            <span className="text-sm text-slate-500">
              {csvRawRows.length} records ready
            </span>
          )}
          {method === "manual" && manualRows.length > 0 && (
            <span className="text-sm text-slate-500">
              {manualRows.length} row{manualRows.length !== 1 ? "s" : ""} entered
            </span>
          )}
          <AButton
            variant="primary"
            onClick={runValidation}
            disabled={!canProceedFromAddData}
            title={!canProceedFromAddData ? "Add data and complete column mapping first" : ""}
          >
            Validate data →
          </AButton>
        </div>
      </div>
    </div>
  );

  /* ------------------------------------------------------------------ */
  /* Step 3: Validate                                                     */
  /* ------------------------------------------------------------------ */
  const StepValidate = () => (
    <ValidationPanel
      rows={validatedRows}
      totalValid={totalValid}
      totalInvalid={totalInvalid}
      totalDuplicate={totalDuplicate}
      totalSelectedForImport={totalSelectedForImport}
      onToggleSelect={toggleRowSelection}
      onSelectAll={selectAll}
      onDeselectAll={deselectAll}
      onRemove={removeRow}
      onEdit={setEditRow}
      onDownloadReport={downloadValidationReport}
      onNext={() => goToStep("preview")}
      onBack={() => goToStep("add-data")}
    />
  );

  /* ------------------------------------------------------------------ */
  /* Step 4: Preview                                                      */
  /* ------------------------------------------------------------------ */
  const StepPreview = () => (
    <PreviewPanel
      rows={validatedRows}
      totalSelectedForImport={totalSelectedForImport}
      onToggleSelect={toggleRowSelection}
      onRemove={removeRow}
      onEdit={setEditRow}
      onSelectAll={selectAll}
      onDeselectAll={deselectAll}
      onConfirm={() => goToStep("confirm")}
      onBack={() => goToStep("validate")}
    />
  );

  /* ------------------------------------------------------------------ */
  /* Step 5: Confirm                                                      */
  /* ------------------------------------------------------------------ */
  const StepConfirm = () => (
    <ConfirmStep
      totalRows={validatedRows.length}
      totalValid={totalValid}
      totalSelectedForImport={totalSelectedForImport}
      totalDuplicate={totalDuplicate}
      totalInvalid={totalInvalid}
      processing={processing}
      onConfirm={() => {
        goToStep("processing");
        runImport().then(() => setHistoryKey((k) => k + 1));
      }}
      onBack={() => goToStep("preview")}
    />
  );

  /* ------------------------------------------------------------------ */
  /* Render                                                               */
  /* ------------------------------------------------------------------ */
  return (
    <div>
      {/* Back link */}
      <Link
        href="/master/clients"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> My Clients
      </Link>

      <PageHeader
        title="Bulk Client Import"
        description="Create multiple clients in a single operation using a CSV file or manual entry."
        actions={
          <div className="flex items-center gap-2">
            <AButton
              variant={view === "wizard" ? "primary" : "secondary"}
              onClick={() => setView("wizard")}
            >
              <FileSpreadsheet className="h-4 w-4" /> New Import
            </AButton>
            <AButton
              variant={view === "history" ? "primary" : "secondary"}
              onClick={() => setView("history")}
            >
              <History className="h-4 w-4" /> Import History
            </AButton>
          </div>
        }
      />

      {view === "history" ? (
        <Card>
          <CardHeader
            title="Import History"
            description="Past bulk import operations for your account."
          />
          <div className="p-5">
            <ImportHistoryPanel masterId={me.id} refreshKey={historyKey} />
          </div>
        </Card>
      ) : (
        <Card>
          <div className="p-5 sm:p-6">
            {/* Only show step indicator for the main workflow steps */}
            {step !== "results" && step !== "processing" && (
              <StepIndicator current={step} />
            )}
            {step === "processing" && <StepIndicator current="confirm" />}

            {step === "choose-method" && <StepChooseMethod />}
            {step === "add-data" && <StepAddData />}
            {step === "validate" && <StepValidate />}
            {step === "preview" && <StepPreview />}
            {step === "confirm" && <StepConfirm />}
            {step === "processing" && <ProcessingStep processed={processed} total={processTotal} />}
            {step === "results" && lastSession && (
              <ImportResults
                session={lastSession}
                onStartAnother={() => {
                  startFresh();
                  setView("wizard");
                }}
                onDownloadFailed={downloadFailedRecords}
                onDownloadFull={downloadFullReport}
              />
            )}
          </div>
        </Card>
      )}

      {/* Edit row modal — available on validate and preview steps */}
      <EditRowModal
        row={editRow}
        onSave={(rowNumber, patch) => {
          updateValidatedRow(rowNumber, patch);
          toast("Row updated and re-validated.", "success");
        }}
        onClose={() => setEditRow(null)}
      />
    </div>
  );
}
