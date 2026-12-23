"use client";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Megaphone,
  Send,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatDate } from "@/lib/utils";

type Announcement = {
  id: number;
  title: string;
  content: string;
  departmentId: number | null;
  departmentName: string | null;
  authorId: number;
  authorName: string;
  createdAt: string;
};

type DepartmentOption = { id: number; name: string };

export function AnnouncementBoard({
  initialAnnouncements,
  departments,
  currentUser,
}: {
  initialAnnouncements: Announcement[];
  departments: DepartmentOption[];
  currentUser: {
    id: number;
    name: string;
    role: "HOD" | "SPV" | "STAFF";
    departmentId: number | null;
    departmentName: string | null;
  };
}) {
  const [announcements, setAnnouncements] =
    useState<Announcement[]>(initialAnnouncements);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          departmentId: departmentId || null,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        announcement?: {
          id: number;
          title: string;
          content: string;
          departmentId: number | null;
          authorId: number;
          createdAt: string;
        };
      };

      if (!response.ok || !data.announcement) {
        setError(data.error ?? "Gagal mengirim informasi.");
        return;
      }

      const selectedDepartment = departments.find(
        (department) => String(department.id) === departmentId,
      );

      setAnnouncements((previous) => [
        {
          id: data.announcement!.id,
          title: data.announcement!.title,
          content: data.announcement!.content,
          departmentId: data.announcement!.departmentId,
          departmentName:
            data.announcement!.departmentId === null
              ? null
              : (selectedDepartment?.name ??
                currentUser.departmentName),
          authorId: currentUser.id,
          authorName: currentUser.name,
          createdAt: data.announcement!.createdAt,
        },
        ...previous,
      ]);
      setTitle("");
      setContent("");
      setDepartmentId("");
      setSuccess(true);
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <section className="card h-fit p-5 xl:col-span-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
            <Megaphone className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink-900">Kirim Masukan Info</h2>
            <p className="text-[11px] text-ink-400">
              Terbuka untuk Staff, SPV, dan HOD.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="announcement-title" className="field-label">
              Judul
            </label>
            <input
              id="announcement-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              minLength={3}
              maxLength={160}
              placeholder="Contoh: Jadwal stock opname minggu ini"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="announcement-content" className="field-label">
              Isi informasi / masukan
            </label>
            <textarea
              id="announcement-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              required
              maxLength={5000}
              placeholder="Tuliskan informasi, masukan, atau pengumuman untuk tim..."
              className="textarea min-h-[140px]"
            />
            <p className="mt-1 text-right text-[10px] text-ink-400">
              {content.length}/5000
            </p>
          </div>

          <div>
            <label htmlFor="announcement-department" className="field-label">
              Untuk Sub-Dept
            </label>
            <select
              id="announcement-department"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              className="select"
            >
              <option value="">
                {currentUser.role === "STAFF"
                  ? `Sub-Dept saya (${currentUser.departmentName ?? "-"})`
                  : "Semua Sub-Dept (Dept. Business Operation)"}
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
            {currentUser.role === "STAFF" ? (
              <p className="mt-1 text-[10px] text-ink-400">
                Staff mengirim ke Sub-Dept sendiri; pengumuman global hanya
                dari SPV/HOD.
              </p>
            ) : null}
          </div>

          {error ? (
            <p className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          ) : null}

          {success ? (
            <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Informasi berhasil dibagikan dan muncul di notifikasi tim.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Bagikan Informasi
          </button>
        </form>
      </section>

      <section className="card overflow-hidden xl:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-ink-900">Info Terbaru</h2>
            <p className="mt-0.5 text-[11px] text-ink-400">
              Dilihat sesuai scope Sub-Dept Anda.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">
            {announcements.length}
          </span>
        </div>

        {announcements.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {announcements.map((announcement) => (
              <li key={announcement.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-ink-900">
                    {announcement.title}
                  </h3>
                  <span
                    className={cn(
                      "pill px-2 py-0.5 text-[10px]",
                      announcement.departmentId === null
                        ? "bg-brand-50 text-brand-700 ring-brand-200"
                        : "bg-slate-50 text-ink-600 ring-slate-200",
                    )}
                  >
                    {announcement.departmentName ?? "Semua Sub-Dept"}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-600">
                  {announcement.content}
                </p>
                <p className="mt-2 text-[10px] text-ink-400">
                  {announcement.authorName} ·{" "}
                  {formatDate(announcement.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={Megaphone}
              title="Belum ada informasi"
              description="Jadilah yang pertama membagikan masukan atau pengumuman untuk tim."
            />
          </div>
        )}
      </section>
    </div>
  );
}
