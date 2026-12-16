"use client";

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Modal } from "@/components/ui/modal";

type ReviewTask = {
  id: number;
  title: string;
  assigneeName: string;
  departmentName: string;
  dueDate: string;
  submittedLabel: string;
  evidenceUrl: string | null;
  notes: string | null;
  priority: "low" | "medium" | "high";
};

export function ReviewButton({ task }: { task: ReviewTask }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState<"approved" | "revision">("approved");
  const [onTime, setOnTime] = useState(true);
  const [qualityScore, setQualityScore] = useState(80);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review",
          decision,
          onTime,
          qualityScore,
          feedback,
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Gagal menyimpan validasi.");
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-ink-950 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm transition hover:bg-ink-800"
      >
        <ShieldCheck className="h-3 w-3" />
        Validasi & Nilai
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Validasi & Nilai Tugas"
        description={`${task.title} · ${task.assigneeName}`}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="grid gap-2 text-[11px] text-ink-500 sm:grid-cols-2">
              <p className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-ink-400" />
                Deadline: <span className="font-semibold text-ink-700">{task.dueDate}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-ink-400" />
                Disubmit: <span className="font-semibold text-ink-700">{task.submittedLabel}</span>
              </p>
              <p className="sm:col-span-2">
                Departemen:{" "}
                <span className="font-semibold text-ink-700">
                  {task.departmentName}
                </span>
              </p>
            </div>

            {task.notes ? (
              <div className="mt-3 border-t border-slate-200/70 pt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                  Catatan staff
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-600">
                  {task.notes}
                </p>
              </div>
            ) : null}

            {task.evidenceUrl ? (
              <a
                href={task.evidenceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-600 hover:text-brand-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Buka bukti laporan
              </a>
            ) : null}
          </div>

          <fieldset>
            <legend className="field-label">Keputusan validasi</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDecision("approved")}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  decision === "approved"
                    ? "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-100"
                    : "border-slate-200 bg-white hover:border-emerald-200"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    decision === "approved"
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-100 text-ink-400"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-xs font-bold text-ink-800">
                    Approved
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-400">
                    Hasil kerja diterima dan tugas selesai.
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDecision("revision")}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  decision === "revision"
                    ? "border-rose-400 bg-rose-50 ring-2 ring-rose-100"
                    : "border-slate-200 bg-white hover:border-rose-200"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    decision === "revision"
                      ? "bg-rose-500 text-white"
                      : "bg-slate-100 text-ink-400"
                  }`}
                >
                  <RotateCcw className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-xs font-bold text-ink-800">
                    Revisi
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-400">
                    Dikembalikan ke staff untuk diperbaiki.
                  </span>
                </span>
              </button>
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`quality-${task.id}`}
                className="field-label flex items-center gap-1.5"
              >
                <Star className="h-3.5 w-3.5 text-amber-500" />
                Quality Score (0–100)
              </label>
              <div className="flex items-center gap-3">
                <input
                  id={`quality-${task.id}`}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={qualityScore}
                  onChange={(event) =>
                    setQualityScore(Number(event.target.value))
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-brand-600"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={qualityScore}
                  onChange={(event) =>
                    setQualityScore(
                      Math.max(0, Math.min(100, Number(event.target.value))),
                    )
                  }
                  className="input w-20 py-2 text-center"
                  aria-label="Nilai quality score"
                />
              </div>
            </div>

            <div>
              <span className="field-label">Ketepatan waktu</span>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 transition hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={onTime}
                  onChange={(event) => setOnTime(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                />
                <span className="text-xs font-medium text-ink-700">
                  Tugas dikerjakan On-Time
                </span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor={`feedback-${task.id}`} className="field-label">
              Feedback untuk staff
            </label>
            <textarea
              id={`feedback-${task.id}`}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              required
              placeholder={
                decision === "approved"
                  ? "Contoh: Hasil kerja rapi dan bukti pendukung lengkap."
                  : "Contoh: Mohon lengkapi rekonsiliasi dan unggah ulang bukti."
              }
              className="textarea"
            />
          </div>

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
                <ShieldCheck className="h-4 w-4" />
              )}
              Simpan Validasi
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
