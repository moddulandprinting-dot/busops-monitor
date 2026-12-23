"use client";

import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  FileText,
  Link2,
  ListFilter,
  Loader2,
  Paperclip,
  Plus,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badges";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import {
  DAY_LABELS,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  normalizeTaskPriority,
  type Role,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import {
  ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_LABEL,
  isImageDataUrl,
  readFileAsDataUrl,
  validateAttachmentDataUrl,
} from "@/lib/uploads";
import {
  cn,
  formatDateShort,
  getDeadlineInfo,
  DEADLINE_TONE_CLASSES,
  initials,
} from "@/lib/utils";

type BoardTask = {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: number;
  assigneeName: string;
  assigneeRole: Role;
  creatorId: number;
  departmentId: number;
  departmentName: string;
  week: number;
  dayOfWeek: number;
  dueDate: string;
  notes: string | null;
  evidenceUrl: string | null;
  proofLink: string | null;
  evidenceFileName: string | null;
  evidenceFileUrl: string | null;
  reviewAttachmentName: string | null;
  reviewAttachmentUrl: string | null;
  qualityScore: number | null;
  onTime: boolean | null;
  feedback: string | null;
};

type Staff = {
  id: number;
  name: string;
  email: string;
  title: string | null;
  role: Role;
  departmentId: number | null;
  departmentName: string | null;
  avatarUrl: string | null;
};

type Day = {
  label: string;
  date: string;
  short: string;
};

const taskAccent: Record<TaskStatus, string> = {
  todo: "border-l-slate-300 hover:bg-slate-50",
  in_progress: "border-l-blue-400 hover:bg-blue-50/40",
  submitted: "border-l-amber-400 hover:bg-amber-50/40",
  approved: "border-l-emerald-400 hover:bg-emerald-50/40",
  revision: "border-l-rose-400 hover:bg-rose-50/40",
};

const statusDot: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  submitted: "bg-amber-500",
  approved: "bg-emerald-500",
  revision: "bg-rose-500",
};

async function readError(response: Response, fallback: string) {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error ?? fallback;
  } catch {
    return fallback;
  }
}

function AddTaskForm({
  week,
  day,
  dayOfWeek,
  staff,
  targetStaffId,
  lockAssignee,
  onCancel,
  onSaved,
}: {
  week: number;
  day: Day;
  dayOfWeek: number;
  staff: Staff[];
  targetStaffId: number;
  lockAssignee: boolean;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [assigneeId, setAssigneeId] = useState(targetStaffId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("batch");
  const [dueDate, setDueDate] = useState(day.date);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supervisors = staff.filter((member) => member.role === "SPV");
  const teamStaff = staff.filter((member) => member.role !== "SPV");
  const selectedMember =
    staff.find((member) => member.id === assigneeId) ??
    staff.find((member) => member.id === targetStaffId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assigneeId,
          title,
          description,
          priority,
          dueDate,
          week,
          dayOfWeek,
        }),
      });

      if (!response.ok) {
        setError(await readError(response, "Gagal menambahkan tugas."));
        return;
      }

      onSaved();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
      <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-500">
        <CalendarDays className="h-4 w-4 text-slate-400" />
        Week {week} · {day.label}, {day.short}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="add-assignee" className="field-label">
            PIC
          </label>
          <select
            id="add-assignee"
            value={assigneeId}
            onChange={(event) => setAssigneeId(Number(event.target.value))}
            disabled={lockAssignee}
            className={cn(
              "select",
              lockAssignee && "cursor-not-allowed bg-slate-100 text-ink-500",
            )}
          >
            {supervisors.length > 0 ? (
              <optgroup label="Supervisor (SPV)">
                {supervisors.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                    {member.departmentName ? ` · ${member.departmentName}` : ""}
                  </option>
                ))}
              </optgroup>
            ) : null}
            {teamStaff.length > 0 ? (
              <optgroup label="Staff">
                {teamStaff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                    {member.departmentName ? ` · ${member.departmentName}` : ""}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
          {lockAssignee ? (
            <p className="mt-1 text-[10px] text-ink-400">
              Terkunci ke akun Anda untuk tugas mandiri.
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="add-department" className="field-label">
            Sub-Dept
          </label>
          <input
            id="add-department"
            value={selectedMember?.departmentName ?? "-"}
            readOnly
            disabled
            className="input cursor-not-allowed bg-slate-50 text-slate-500"
          />
          <p className="mt-1 text-[10px] text-ink-400">
            Dept. Business Operation · otomatis mengikuti PIC.
          </p>
        </div>
        <div>
          <label htmlFor="add-priority" className="field-label">
            Prioritas
          </label>
          <select
            id="add-priority"
            value={priority}
            onChange={(event) =>
              setPriority(event.target.value as TaskPriority)
            }
            className="select"
          >
            {TASK_PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {TASK_PRIORITY_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="add-due-date" className="field-label">
            Deadline
          </label>
          <input
            id="add-due-date"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            required
            className="input"
          />
          <p className="mt-1 text-[10px] text-ink-400">
            Default mengikuti hari jadwal, bisa diubah.
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="add-title" className="field-label">
          Judul tugas
        </label>
        <input
          id="add-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={160}
          placeholder="Contoh: Rekonsiliasi bank statement BCA"
          className="input"
        />
      </div>

      <div>
        <label htmlFor="add-description" className="field-label">
          Deskripsi <span className="font-normal text-ink-400">(opsional)</span>
        </label>
        <textarea
          id="add-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Konteks, output yang diharapkan, atau catatan tambahan..."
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
        <button type="button" onClick={onCancel} className="btn-secondary">
          Batal
        </button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Tambah Tugas
        </button>
      </div>
    </form>
  );
}

function TaskDetail({
  task,
  user,
  onSaved,
}: {
  task: BoardTask;
  user: { id: number; role: Role };
  onSaved: () => void;
}) {
  const canEdit = task.assigneeId === user.id && task.status !== "approved";
  const canReview =
    (user.role === "HOD" || user.role === "SPV") &&
    task.assigneeId !== user.id &&
    task.status === "submitted" &&
    (user.role === "HOD" || task.assigneeRole !== "SPV");

  const initialStatus: TaskStatus =
    task.status === "revision" ? "in_progress" : task.status;

  const [status, setStatus] = useState<TaskStatus>(
    initialStatus === "approved" ? "submitted" : initialStatus,
  );
  const [notes, setNotes] = useState(task.notes ?? "");
  const [priority, setPriority] = useState<TaskPriority>(
    normalizeTaskPriority(task.priority),
  );
  const [proofLink, setProofLink] = useState(
    task.proofLink ?? task.evidenceUrl ?? "",
  );
  const [fileUrl, setFileUrl] = useState(task.evidenceFileUrl ?? "");
  const [fileName, setFileName] = useState(task.evidenceFileName ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deadline = getDeadlineInfo(task.dueDate);
  const existingProofLink = task.proofLink ?? task.evidenceUrl;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setError(`Ukuran file maksimal ${MAX_ATTACHMENT_LABEL}.`);
      event.target.value = "";
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const validation = validateAttachmentDataUrl(dataUrl);
      if (validation) {
        setError(validation);
        return;
      }
      setFileUrl(dataUrl);
      setFileName(file.name);
      setError(null);
    } catch {
      setError("Gagal membaca file.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (status === "submitted" && !proofLink.trim() && !fileUrl) {
      setError(
        "Bukti pendukung wajib diisi sebelum submit: unggah file ATAU tempel link bukti.",
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          status,
          notes,
          priority,
          proofLink,
          dueDate,
          evidenceFileUrl: fileUrl,
          evidenceFileName: fileName,
        }),
      });

      if (!response.ok) {
        setError(await readError(response, "Gagal memperbarui tugas."));
        return;
      }

      onSaved();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full space-y-5 text-left">
      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={task.status} />
          {task.creatorId === task.assigneeId ? (
            <span className="pill bg-brand-50 text-brand-700 ring-brand-200">
              Mandiri
            </span>
          ) : null}
          <span
            className={cn(
              "pill",
              normalizeTaskPriority(task.priority) === "deep"
                ? "bg-aei-navy/10 text-aei-navy ring-aei-navy/20"
                : "bg-slate-100 text-slate-700 ring-slate-200",
            )}
          >
            {TASK_PRIORITY_LABELS[normalizeTaskPriority(task.priority)]}
          </span>
          <span
            className={cn(
              "pill",
              DEADLINE_TONE_CLASSES[deadline.tone],
            )}
          >
            <CalendarDays className="h-3 w-3" />
            {formatDateShort(task.dueDate)} · {deadline.label}
          </span>
          <span className="text-[11px] text-ink-400">
            Sub-Dept {task.departmentName} · {DAY_LABELS[task.dayOfWeek - 1]}
          </span>
        </div>
        {task.description ? (
          <p className="mt-3 text-xs leading-relaxed text-ink-500">
            {task.description}
          </p>
        ) : null}
      </div>

      {task.feedback ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
            Feedback SPV/HOD
          </p>
          <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-amber-900">
            {task.feedback}
          </p>
          {task.qualityScore !== null ? (
            <p className="mt-2 text-[10px] font-semibold text-amber-700">
              Quality score: {task.qualityScore}/100 ·{" "}
              {task.onTime ? "On-time" : "Terlambat"}
            </p>
          ) : null}
          {task.reviewAttachmentUrl ? (
            <div className="mt-3 border-t border-amber-200/70 pt-3">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                <Paperclip className="h-3 w-3" />
                Lampiran petunjuk revisi
              </p>
              {isImageDataUrl(task.reviewAttachmentUrl) ? (
                <a
                  href={task.reviewAttachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 block overflow-hidden rounded-lg border border-amber-200 bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={task.reviewAttachmentUrl}
                    alt={task.reviewAttachmentName ?? "Lampiran revisi"}
                    className="max-h-56 w-full object-contain"
                  />
                </a>
              ) : (
                <a
                  href={task.reviewAttachmentUrl}
                  download={task.reviewAttachmentName ?? "lampiran-revisi"}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200 hover:bg-amber-100"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {task.reviewAttachmentName ?? "Unduh lampiran revisi"}
                </a>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {task.notes ? (
        <div>
          <p className="field-label">Catatan hasil kerja</p>
          <p className="rounded-xl border border-slate-100 p-3 text-xs leading-relaxed text-ink-600">
            {task.notes}
          </p>
        </div>
      ) : null}

      {existingProofLink ? (
        <a
          href={existingProofLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50 px-3.5 py-3 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
        >
          <Link2 className="h-4 w-4" />
          Buka link bukti
          <ExternalLink className="ml-auto h-3.5 w-3.5" />
        </a>
      ) : null}

      {task.evidenceFileUrl ? (
        <div className="rounded-xl border border-brand-100 bg-brand-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-700">
            <Paperclip className="h-3 w-3" />
            File bukti terunggah
          </p>
          {isImageDataUrl(task.evidenceFileUrl) ? (
            <a
              href={task.evidenceFileUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block overflow-hidden rounded-lg border border-brand-100 bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={task.evidenceFileUrl}
                alt={task.evidenceFileName ?? "Bukti pekerjaan"}
                className="max-h-56 w-full object-contain"
              />
            </a>
          ) : (
            <a
              href={task.evidenceFileUrl}
              download={task.evidenceFileName ?? "bukti-pekerjaan"}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200 hover:bg-brand-100"
            >
              <FileText className="h-3.5 w-3.5" />
              {task.evidenceFileName ?? "Unduh file bukti"}
            </a>
          )}
        </div>
      ) : null}

      {canEdit ? (
        <form
          onSubmit={handleSubmit}
          className="w-full space-y-4 border-t border-slate-100 pt-5 text-left"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="task-status" className="field-label">
                Status pekerjaan
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as TaskStatus)
                }
                className="select"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submitted</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className="field-label">
                Prioritas
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as TaskPriority)
                }
                className="select"
              >
                {TASK_PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {TASK_PRIORITY_LABELS[item]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-due-date" className="field-label">
                Deadline
              </label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
                className="input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="task-notes" className="field-label">
              Catatan hasil kerja
            </label>
            <textarea
              id="task-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Tuliskan progres, kendala, atau hasil pekerjaan..."
              className="textarea"
            />
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Paperclip className="h-3.5 w-3.5" />
              Bukti pendukung (pilih salah satu / keduanya)
            </p>

            <div className="mt-3">
              <label htmlFor="task-evidence" className="field-label">
                Tempel link bukti
              </label>
              <input
                id="task-evidence"
                type="url"
                value={proofLink}
                onChange={(event) => setProofLink(event.target.value)}
                placeholder="https://drive.anemone.id/..."
                className="input"
              />
            </div>

            <div className="mt-3">
              <label htmlFor="task-evidence-file" className="field-label">
                Atau upload file (maks {MAX_ATTACHMENT_LABEL})
              </label>
              <input
                id="task-evidence-file"
                type="file"
                accept={ATTACHMENT_ACCEPT}
                onChange={handleFileChange}
                className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-white text-xs text-ink-500 file:mr-3 file:rounded-l-xl file:border-0 file:bg-slate-50 file:px-3.5 file:py-2.5 file:text-xs file:font-semibold file:text-ink-700 hover:file:bg-slate-100"
              />
              {fileUrl ? (
                <div className="mt-2 flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <FileText className="h-3 w-3" />
                  <span className="min-w-0 flex-1 truncate">
                    {fileName || "File bukti"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFileUrl("");
                      setFileName("");
                    }}
                    className="rounded p-0.5 hover:bg-emerald-100"
                    aria-label="Hapus file"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : null}
            </div>

            <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
              Wajib minimal salah satu sebelum status Submitted. File disimpan
              aman sebagai data terenkode di database (kompatibel Vercel).
            </p>
          </div>

          {error ? (
            <p className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ClipboardCheck className="h-4 w-4" />
              )}
              Simpan Perubahan
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-ink-500">
            {task.status === "approved"
              ? "Tugas ini sudah approved dan dikunci oleh sistem."
              : canReview
                ? "Tugas ini menunggu validasi dan penilaian Anda."
                : "Mode lihat: hanya pemilik tugas yang dapat memperbarui laporan."}
          </div>
          {canReview ? (
            <Link
              href="/tasks?status=submitted"
              className="btn-primary w-full"
            >
              <ShieldCheck className="h-4 w-4" />
              Validasi & Nilai
            </Link>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function WeeklyBoard({
  week,
  days,
  staff,
  departments,
  tasks,
  user,
}: {
  week: number;
  days: Day[];
  staff: Staff[];
  departments: Array<{ id: number; name: string }>;
  tasks: BoardTask[];
  user: { id: number; name: string; role: Role };
}) {
  const router = useRouter();
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all",
  );
  const [scope, setScope] = useState<"all" | "mine" | "team">("all");
  const [addTarget, setAddTarget] = useState<{
    staffId: number;
    day: number;
  } | null>(null);
  const [selectedTask, setSelectedTask] = useState<BoardTask | null>(null);

  const canManage = user.role === "HOD" || user.role === "SPV";
  const canFilterDepartments =
    user.role === "HOD" || (user.role === "SPV" && departments.length > 1);

  const scopedTasks = tasks.filter((task) => {
    if (scope === "mine") return task.assigneeId === user.id;
    if (scope === "team") return task.assigneeId !== user.id;
    return true;
  });

  const visibleTasks = scopedTasks.filter(
    (task) =>
      (departmentFilter === "all" ||
        String(task.departmentId) === departmentFilter) &&
      (priorityFilter === "all" ||
        normalizeTaskPriority(task.priority) === priorityFilter),
  );

  const visibleStaff = staff.filter((member) => {
    if (departmentFilter === "all") return true;
    if (String(member.departmentId) === departmentFilter) return true;
    return visibleTasks.some((task) => task.assigneeId === member.id);
  });

  const targetStaff = addTarget
    ? staff.find((member) => member.id === addTarget.staffId)
    : null;

  const totalSubmitted = visibleTasks.filter(
    (task) => task.status === "submitted",
  ).length;
  const totalApproved = visibleTasks.filter(
    (task) => task.status === "approved",
  ).length;

  function tasksFor(staffId: number, dayOfWeek: number) {
    return visibleTasks.filter(
      (task) => task.assigneeId === staffId && task.dayOfWeek === dayOfWeek,
    );
  }

  function refreshAndClose() {
    setAddTarget(null);
    setSelectedTask(null);
    router.refresh();
  }

  return (
    <>
      {user.role === "SPV" ? (
        <div className="mb-4 flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(
            [
              { key: "all", label: "Semua" },
              { key: "mine", label: "Tugas Saya (dari HOD)" },
              { key: "team", label: "Tugas Tim Staff" },
            ] as const
          ).map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setScope(option.key)}
              className={cn(
                "rounded-lg px-3 py-2 text-xs font-semibold transition",
                scope === option.key
                  ? "bg-ink-950 text-white shadow-sm"
                  : "text-ink-500 hover:bg-slate-100 hover:text-ink-800",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill bg-brand-50 text-brand-700 ring-brand-200">
              <CalendarDays className="h-3 w-3" />
              Week {week}
            </span>
            <span className="pill bg-slate-50 text-ink-600 ring-slate-200">
              {visibleTasks.length} tugas
            </span>
            <span className="pill bg-amber-50 text-amber-700 ring-amber-200">
              <Clock3 className="h-3 w-3" />
              {totalSubmitted} submitted
            </span>
            <span className="pill bg-emerald-50 text-emerald-700 ring-emerald-200">
              <CheckCircle2 className="h-3 w-3" />
              {totalApproved} approved
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <ListFilter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(event.target.value as "all" | TaskPriority)
                }
                className="h-9 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-semibold text-slate-600 outline-none transition hover:bg-slate-50 focus:border-aei-teal focus:ring-4 focus:ring-aei-teal/10 sm:w-auto"
                aria-label="Filter prioritas"
              >
                <option value="all">Semua Prioritas</option>
                {TASK_PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {TASK_PRIORITY_LABELS[item]}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
            {canFilterDepartments ? (
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <select
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  className="h-9 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-semibold text-slate-600 outline-none transition hover:bg-slate-50 focus:border-aei-teal focus:ring-4 focus:ring-aei-teal/10 sm:w-auto"
                  aria-label="Filter sub-dept"
                >
                  <option value="all">Semua Sub-Dept</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            ) : null}
            <span className="hidden items-center gap-1.5 text-[10px] font-medium text-ink-400 md:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Klik tugas untuk detail
            </span>
          </div>
        </div>

        {visibleStaff.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1260px] border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 w-56 border-b border-r border-slate-100 bg-slate-50/95 px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-ink-400 backdrop-blur">
                    Staff / Sub-Dept
                  </th>
                  {days.map((day) => (
                    <th
                      key={day.label}
                      className="border-b border-slate-100 bg-slate-50/70 px-3 py-3 text-left"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
                        {day.label}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-ink-400">
                        {day.short}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleStaff.map((member) => (
                  <tr key={member.id} className="group/row">
                    <td className="sticky left-0 z-10 border-b border-r border-slate-100 bg-white px-4 py-4 align-top group-hover/row:bg-slate-50/50">
                      <div className="flex items-start gap-2.5">
                        <Avatar
                          name={member.name}
                          initials={initials(member.name)}
                          src={member.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink-800">
                            {member.name}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] text-ink-400">
                            {member.departmentName}
                          </p>
                          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-ink-500">
                            <UserRound className="h-2.5 w-2.5" />
                            {member.role === "SPV" ? "Supervisor" : "Staff"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {days.map((day, dayIndex) => {
                      const dayOfWeek = dayIndex + 1;
                      const dayTasks = tasksFor(member.id, dayOfWeek);
                      return (
                        <td
                          key={day.label}
                          className="border-b border-slate-100 px-2 py-2.5 align-top"
                        >
                          <div className="min-h-[96px] space-y-1.5">
                            {dayTasks.map((task) => {
                              const deadline = getDeadlineInfo(task.dueDate);
                              return (
                                <button
                                  key={task.id}
                                  type="button"
                                  onClick={() => setSelectedTask(task)}
                                  className={cn(
                                    "w-full rounded-lg border border-slate-100 border-l-[3px] bg-white p-2 text-left shadow-sm transition",
                                    taskAccent[task.status],
                                  )}
                                >
                                  <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-ink-800">
                                    {task.title}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                        statusDot[task.status],
                                      )}
                                    />
                                    <span className="text-[9px] font-medium text-ink-400">
                                      {TASK_STATUS_LABELS[task.status]}
                                    </span>
                                    {task.creatorId === task.assigneeId ? (
                                      <span className="rounded bg-brand-50 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-brand-600">
                                        Mandiri
                                      </span>
                                    ) : null}
                                    <span
                                      className={cn(
                                        "ml-auto rounded px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide",
                                        normalizeTaskPriority(task.priority) ===
                                          "deep"
                                          ? "bg-aei-navy/10 text-aei-navy"
                                          : "bg-slate-100 text-slate-500",
                                      )}
                                    >
                                      {
                                        TASK_PRIORITY_LABELS[
                                          normalizeTaskPriority(task.priority)
                                        ]
                                      }
                                    </span>
                                  </div>
                                  <span
                                    className={cn(
                                      "mt-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[8px] font-semibold ring-1 ring-inset",
                                      DEADLINE_TONE_CLASSES[deadline.tone],
                                    )}
                                  >
                                    <CalendarDays className="h-2.5 w-2.5" />
                                    {formatDateShort(task.dueDate)}
                                    {deadline.tone === "overdue"
                                      ? " · Overdue"
                                      : deadline.tone === "today"
                                        ? " · Hari ini"
                                        : deadline.tone === "soon"
                                          ? " · Segera"
                                          : ""}
                                  </span>
                                </button>
                              );
                            })}

                            {(member.id === user.id
                              ? user.role === "STAFF" || user.role === "SPV"
                              : canManage) ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setAddTarget({
                                    staffId: member.id,
                                    day: dayOfWeek,
                                  })
                                }
                                className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 px-2 py-1.5 text-[9px] font-semibold text-ink-400 transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-600"
                              >
                                <Plus className="h-3 w-3" />
                                Tambah
                              </button>
                            ) : null}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={UserRound}
              title={
                departmentFilter !== "all" || priorityFilter !== "all"
                  ? "Tidak ada anggota atau tugas dengan filter ini"
                  : "Belum ada staff dalam scope"
              }
              description={
                departmentFilter !== "all" || priorityFilter !== "all"
                  ? "Pilih Sub-Dept/prioritas lain atau kembali ke semua filter."
                  : "Tambahkan staff di menu Manajemen User agar jadwal mingguan dapat ditampilkan."
              }
            />
          </div>
        )}
      </div>

      <Modal
        open={addTarget !== null}
        onClose={() => setAddTarget(null)}
        title="Tambah Tugas Baru"
        description={
          targetStaff
            ? `Untuk ${targetStaff.name} · Sub-Dept ${targetStaff.departmentName}`
            : undefined
        }
        size="md"
      >
        {addTarget && targetStaff ? (
          <AddTaskForm
            key={`${addTarget.staffId}-${addTarget.day}`}
            week={week}
            day={days[addTarget.day - 1]}
            dayOfWeek={addTarget.day}
            staff={staff}
            targetStaffId={addTarget.staffId}
            lockAssignee={
              user.role === "STAFF" && addTarget.staffId === user.id
            }
            onCancel={() => setAddTarget(null)}
            onSaved={refreshAndClose}
          />
        ) : null}
      </Modal>

      <Modal
        open={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title ?? "Detail Tugas"}
        description={
          selectedTask
            ? `Ditugaskan kepada ${selectedTask.assigneeName} · Sub-Dept ${selectedTask.departmentName}`
            : undefined
        }
        size="md"
      >
        {selectedTask ? (
          <TaskDetail
            key={selectedTask.id}
            task={selectedTask}
            user={user}
            onSaved={refreshAndClose}
          />
        ) : null}
      </Modal>
    </>
  );
}
