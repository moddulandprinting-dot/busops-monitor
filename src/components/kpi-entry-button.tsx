"use client";

import { AlertCircle, Loader2, Pencil, Plus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Modal } from "@/components/ui/modal";
import {
  KPI_ENTRY_STATUS_LABELS,
  KPI_SCORING_TYPE_LABELS,
  type KpiEntryStatus,
  type KpiScoringType,
} from "@/lib/constants";

type EntryButtonProps = {
  definition: {
    id: number;
    name: string;
    targetText: string;
    targetValue: number;
    scoringType: KpiScoringType;
    weight: number;
    pilar: string | null;
    department: string | null;
  };
  entry: {
    actualValue: number | null;
    status: KpiEntryStatus;
    naReason: string | null;
    evidenceNote: string | null;
    evidenceUrl: string | null;
  } | null;
  periodMonth: string;
  userId?: number | null;
  targetName?: string;
  /**
   * KPI Department (HOD): sembunyikan input Link Bukti. API tetap menerima
   * evidenceUrl sebagai field opsional untuk kompatibilitas data lama.
   */
  hideEvidenceUrl?: boolean;
  /** Mode controlled: buka/tutup modal dari parent (mis. klik baris tabel). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Sembunyikan tombol pemicu ketika modal dibuka dari elemen lain. */
  hideTrigger?: boolean;
};

export function KpiEntryButton({
  definition,
  entry,
  periodMonth,
  userId,
  targetName,
  hideEvidenceUrl = false,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: EntryButtonProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  function setOpen(next: boolean) {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  }
  const [actualInput, setActualInput] = useState("");
  const [isNa, setIsNa] = useState(false);
  const [naReason, setNaReason] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasRealisation = Boolean(entry && entry.status !== "EMPTY");

  useEffect(() => {
    if (!open) return;
    setActualInput(
      entry?.actualValue !== null && entry?.actualValue !== undefined
        ? String(entry.actualValue)
        : "",
    );
    setIsNa(entry?.status === "NA");
    setNaReason(entry?.naReason ?? "");
    setEvidenceNote(entry?.evidenceNote ?? "");
    setEvidenceUrl(entry?.evidenceUrl ?? "");
    setError(null);
    setLoading(false);
    // Sinkronisasi form hanya saat modal dibuka; entry tidak dimasukkan ke
    // dependency agar isian user tidak ter-reset saat mengetik.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (isNa && !naReason.trim()) {
      setError("Alasan N/A wajib diisi.");
      return;
    }

    let parsedActual: number | null = null;
    if (!isNa && actualInput.trim() !== "") {
      parsedActual = Number(actualInput);
      if (!Number.isFinite(parsedActual) || parsedActual < 0) {
        setError("Nilai realisasi harus berupa angka non-negatif yang valid.");
        return;
      }
    }

    setLoading(true);
    try {
      const response = await fetch("/api/kpi/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kpiDefinitionId: definition.id,
          periodMonth,
          ...(userId !== null && userId !== undefined ? { userId } : {}),
          status: isNa ? "NA" : "",
          actualValue: isNa ? null : parsedActual,
          naReason: isNa ? naReason.trim() : "",
          evidenceNote: evidenceNote.trim(),
          evidenceUrl: evidenceUrl.trim(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Gagal menyimpan realisasi KPI.");
        return;
      }

      setOpen(false);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {hideTrigger ? null : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-ink-600 shadow-sm transition hover:border-aei-teal hover:text-aei-teal"
        >
          {hasRealisation ? (
            <Pencil className="h-3 w-3" />
          ) : (
            <Plus className="h-3 w-3" />
          )}
          {hasRealisation ? "Edit Realisasi" : "Input Realisasi"}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={hasRealisation ? "Edit Realisasi KPI" : "Input Realisasi KPI"}
        description={`${definition.name}${targetName ? ` · ${targetName}` : ""} · ${periodMonth}`}
        size="md"
      >
        <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="grid gap-2 text-[11px] text-slate-500 sm:grid-cols-2">
              <p>
                Target:{" "}
                <span className="font-semibold text-slate-800">
                  {definition.targetText} ({definition.targetValue})
                </span>
              </p>
              <p>
                Bobot:{" "}
                <span className="font-semibold text-slate-800">
                  {definition.weight}%
                </span>
              </p>
              <p className="sm:col-span-2">
                Rumus:{" "}
                <span className="font-semibold text-slate-800">
                  {KPI_SCORING_TYPE_LABELS[definition.scoringType]}
                </span>
              </p>
              {definition.pilar || definition.department ? (
                <p className="sm:col-span-2 text-[10px] text-slate-400">
                  {[definition.pilar && `Pilar ${definition.pilar}`, definition.department && `Sub-Dept ${definition.department}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:bg-slate-50">
            <input
              type="checkbox"
              checked={isNa}
              onChange={(event) => setIsNa(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-aei-teal"
            />
            <span>
              <span className="block text-xs font-bold text-ink-800">
                Tandai N/A untuk periode ini
              </span>
              <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-400">
                KPI N/A dengan alasan tidak dihitung sebagai 0 dan dikeluarkan
                dari pembagi bobot applicable.
              </span>
            </span>
          </label>

          {isNa ? (
            <div className="w-full">
              <label htmlFor={`na-reason-${definition.id}`} className="field-label">
                Alasan N/A <span className="text-rose-500">*</span>
              </label>
              <textarea
                id={`na-reason-${definition.id}`}
                value={naReason}
                onChange={(event) => setNaReason(event.target.value)}
                required
                maxLength={1000}
                placeholder="Contoh: Tidak ada transaksi capex pada bulan ini."
                className="textarea w-full"
              />
            </div>
          ) : (
            <div className="w-full">
              <label htmlFor={`actual-${definition.id}`} className="field-label">
                Nilai Realisasi
              </label>
              <input
                id={`actual-${definition.id}`}
                type="number"
                min={0}
                step="any"
                value={actualInput}
                onChange={(event) => setActualInput(event.target.value)}
                placeholder={`Target ${definition.targetValue}`}
                className="input"
              />
              <p className="mt-1.5 text-[10px] leading-relaxed text-ink-400">
                Skor dan status On Target / Off Target dihitung otomatis oleh
                sistem. Kosongkan nilai untuk menyimpan status EMPTY (belum
                diisi).
              </p>
            </div>
          )}

          <div className="w-full space-y-4">
            <div className="w-full">
              <label htmlFor={`evidence-note-${definition.id}`} className="field-label">
                Catatan
              </label>
              <textarea
                id={`evidence-note-${definition.id}`}
                value={evidenceNote}
                onChange={(event) => setEvidenceNote(event.target.value)}
                maxLength={2000}
                placeholder="Ringkasan sumber data atau penjelasan realisasi."
                className="textarea min-h-[80px] w-full"
              />
            </div>
            {hideEvidenceUrl ? null : (
              <div className="w-full">
                <label htmlFor={`evidence-url-${definition.id}`} className="field-label">
                  Link Bukti (opsional)
                </label>
                <input
                  id={`evidence-url-${definition.id}`}
                  type="url"
                  value={evidenceUrl}
                  onChange={(event) => setEvidenceUrl(event.target.value)}
                  placeholder="https://..."
                  className="input"
                />
                <p className="mt-1.5 text-[10px] leading-relaxed text-ink-400">
                  Gunakan URL http/https yang dapat diakses untuk audit.
                </p>
              </div>
            )}
          </div>

          {entry?.status ? (
            <p className="text-[10px] text-ink-400">
              Status saat ini:{" "}
              <span className="font-semibold text-ink-600">
                {KPI_ENTRY_STATUS_LABELS[entry.status]}
              </span>
            </p>
          ) : null}

          {error ? (
            <p className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Simpan Realisasi
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
