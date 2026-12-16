"use client";

import { DatabaseZap, Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";

export function SeedButton() {
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  async function handleSeed() {
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          confirmReset
            ? {
                force: true,
                resetConfirmation: "RESET_BUSOPS_DEMO",
              }
            : { force: false },
        ),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        users?: number;
        tasks?: number;
        skippedTasks?: boolean;
      };

      if (!response.ok) {
        if (response.status === 409) {
          setConfirmReset(true);
          setMessage({
            type: "warning",
            text: "Data awal sudah ada. Klik sekali lagi untuk reset total data demo.",
          });
          return;
        }

        setMessage({
          type: "error",
          text: data.error ?? "Seed data gagal.",
        });
        return;
      }

      if (data.skippedTasks && !confirmReset) {
        setConfirmReset(true);
        setMessage({
          type: "warning",
          text: "Data awal sudah tersedia. Klik sekali lagi untuk reset total data demo.",
        });
        return;
      }

      setConfirmReset(false);
      setMessage({
        type: "success",
        text:
          data.message ??
          `Seed berhasil: ${data.users ?? 0} pengguna, ${data.tasks ?? 0} tugas.`,
      });
    } catch {
      setMessage({
        type: "error",
        text: "Tidak dapat menghubungi server seed.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleSeed}
        disabled={loading}
        className={
          confirmReset
            ? "btn w-full border border-rose-200 bg-rose-50 py-2 text-xs text-rose-700 hover:bg-rose-100 focus:ring-rose-100"
            : "btn-secondary w-full py-2 text-xs"
        }
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : confirmReset ? (
          <RotateCcw className="h-3.5 w-3.5" />
        ) : (
          <DatabaseZap className="h-3.5 w-3.5" />
        )}
        {loading
          ? "Menyiapkan data..."
          : confirmReset
            ? "Konfirmasi Reset Data"
            : "Reset / Seed Data Awal"}
      </button>
      {message ? (
        <p
          aria-live="polite"
          className={`mt-2 text-center text-[11px] leading-relaxed ${
            message.type === "success"
              ? "text-emerald-600"
              : message.type === "warning"
                ? "text-amber-600"
                : "text-rose-600"
          }`}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
