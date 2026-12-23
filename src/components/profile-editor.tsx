"use client";

import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  Loader2,
  Mail,
  Save,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";

import { ChangePasswordModal } from "@/components/change-password-modal";
import { AVATAR_PRESETS, Avatar } from "@/components/ui/avatar";
import {
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_LABEL,
  compressImageFile,
  validateAttachmentDataUrl,
} from "@/lib/uploads";
import { cn, initials } from "@/lib/utils";

export function ProfileEditor({
  user,
}: {
  user: {
    name: string;
    email: string;
    roleLabel: string;
    title: string | null;
    departmentName: string | null;
    avatarUrl: string | null;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_ATTACHMENT_BYTES * 4) {
      setError("Ukuran foto asli maksimal 8MB.");
      event.target.value = "";
      return;
    }

    try {
      const compressed = await compressImageFile(file, 256, 0.82);
      const validation = validateAttachmentDataUrl(compressed, {
        imagesOnly: true,
      });
      if (validation) {
        setError(validation);
        return;
      }
      setAvatarUrl(compressed);
      setError(null);
      setSuccess(false);
    } catch {
      setError("Gagal memproses gambar. Coba file lain.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatarUrl }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Gagal menyimpan profil.");
        return;
      }

      setSuccess(true);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <section className="card p-5 xl:col-span-7">
        <h2 className="text-sm font-bold text-ink-900">Identitas & Avatar</h2>
        <p className="mt-1 text-xs text-ink-400">
          Foto/avatar tampil di sidebar, topbar, dan kartu user.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="flex flex-col gap-4 rounded-2xl bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-100 sm:flex-row sm:items-center">
            <Avatar
              name={name || user.name}
              initials={initials(name || user.name)}
              src={avatarUrl}
              size="lg"
              className="ring-2 ring-white"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink-900">{name || user.name}</p>
              <p className="text-[11px] text-ink-400">
                {user.roleLabel}
                {user.departmentName
                  ? ` · Sub-Dept ${user.departmentName}`
                  : " · Seluruh Sub-Dept"}
                {" · Dept. Business Operation"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-600 shadow-sm ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50">
                  <Upload className="h-3 w-3" />
                  Upload foto
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
                {avatarUrl ? (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(null)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    Reset avatar
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div>
            <p className="field-label flex items-center gap-1.5">
              <ImagePlus className="h-3.5 w-3.5 text-ink-400" />
              Avatar bawaan web
            </p>
            <div className="flex flex-wrap gap-2">
              {AVATAR_PRESETS.map((preset) => {
                const value = `preset:${preset.key}`;
                const active = avatarUrl === value;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setAvatarUrl(value);
                      setSuccess(false);
                    }}
                    title={preset.label}
                    aria-label={`Pilih avatar ${preset.label}`}
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-full text-xs font-bold transition",
                      preset.className,
                      active
                        ? "ring-2 ring-ink-900 ring-offset-2"
                        : "ring-1 ring-slate-200 hover:ring-2 hover:ring-slate-300",
                    )}
                  >
                    {initials(name || user.name)}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
              Foto dikompres otomatis (maks {MAX_ATTACHMENT_LABEL} setelah
              kompresi) lalu disimpan sebagai data aman di database.
            </p>
          </div>

          <div>
            <label htmlFor="profile-name" className="field-label">
              Nama / Username
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSuccess(false);
              }}
              required
              minLength={2}
              maxLength={100}
              className="input"
            />
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-500">
              <Mail className="h-3.5 w-3.5 text-ink-400" />
              Email login:{" "}
              <span className="font-semibold text-ink-700">{user.email}</span>
            </p>
            {user.title ? (
              <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-ink-500">
                <UserRound className="h-3.5 w-3.5 text-ink-400" />
                Jabatan: <span className="font-semibold text-ink-700">{user.title}</span>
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
              Profil berhasil diperbarui.
            </p>
          ) : null}

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Simpan Profil
            </button>
          </div>
        </form>
      </section>

      <section className="card h-fit p-5 xl:col-span-5">
        <h2 className="text-sm font-bold text-ink-900">Keamanan Akun</h2>
        <p className="mt-1 text-xs text-ink-400">
          Password disimpan dengan hashing scrypt di server.
        </p>
        <div className="mt-4 rounded-xl bg-slate-50/70 p-4 ring-1 ring-inset ring-slate-100">
          <p className="text-[11px] leading-relaxed text-ink-500">
            Gunakan password yang kuat dan unik. Perubahan password memerlukan
            password saat ini untuk verifikasi.
          </p>
          <button
            type="button"
            onClick={() => setPasswordOpen(true)}
            className="btn-secondary mt-3 w-full"
          >
            <KeyRound className="h-4 w-4" />
            Ubah Password
          </button>
        </div>
      </section>

      {passwordOpen ? (
        <ChangePasswordModal onClose={() => setPasswordOpen(false)} />
      ) : null}
    </div>
  );
}
