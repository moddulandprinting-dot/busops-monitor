"use client";

import {
  CheckCircle2,
  FileText,
  Link2,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ReviewButton, type ReviewTask } from "@/components/review-button";
import { Avatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/ui/badges";
import type { TaskPriority, TaskStatus } from "@/lib/constants";
import { initials } from "@/lib/utils";

export type TaskRowData = {
  id: number;
  title: string;
  description: string | null;
  proofLink: string | null;
  evidenceUrl: string | null;
  evidenceFileUrl: string | null;
  evidenceFileName: string | null;
  assigneeName: string;
  departmentName: string;
  week: number;
  dayLabel: string;
  dueDateShort: string;
  status: TaskStatus;
  priority: TaskPriority;
  qualityScore: number | null;
  onTime: boolean | null;
};

export function TaskTableRow({
  task,
  isAssignee,
  reviewTask,
}: {
  task: TaskRowData;
  isAssignee: boolean;
  /** Terisi hanya jika user berhak menilai tugas ini. */
  reviewTask: ReviewTask | null;
}) {
  const router = useRouter();
  const [reviewOpen, setReviewOpen] = useState(false);

  const canOpenReview = reviewTask !== null;
  const rowClickable = isAssignee || canOpenReview;

  function handleRowClick() {
    if (isAssignee) {
      router.push(`/weekly?week=${task.week}`);
      return;
    }
    if (canOpenReview) setReviewOpen(true);
  }

  return (
    <tr
      onClick={rowClickable ? handleRowClick : undefined}
      onKeyDown={
        rowClickable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleRowClick();
              }
            }
          : undefined
      }
      tabIndex={rowClickable ? 0 : undefined}
      className={`group transition-colors hover:bg-slate-50/60 ${
        rowClickable ? "cursor-pointer" : ""
      }`}
    >
      <td className="table-cell max-w-[300px]">
        <p className="font-semibold text-ink-800">{task.title}</p>
        <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-400">
          {task.description ?? "Tanpa deskripsi"}
        </p>
        {task.proofLink || task.evidenceUrl ? (
          <a
            href={task.proofLink ?? task.evidenceUrl ?? "#"}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600 hover:text-brand-700"
          >
            <Link2 className="h-3 w-3" />
            Link bukti
          </a>
        ) : null}
        {task.evidenceFileUrl ? (
          <a
            href={task.evidenceFileUrl}
            download={task.evidenceFileName ?? "bukti-pekerjaan"}
            onClick={(event) => event.stopPropagation()}
            className="mt-1.5 ml-3 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600 hover:text-brand-700"
          >
            <FileText className="h-3 w-3" />
            File bukti
          </a>
        ) : null}
      </td>

      <td className="table-cell">
        <div className="flex items-center gap-2.5">
          <Avatar
            name={task.assigneeName}
            initials={initials(task.assigneeName)}
            size="sm"
          />
          <div>
            <p className="text-xs font-semibold text-ink-800">
              {task.assigneeName}
            </p>
            <p className="text-[10px] text-ink-400">{task.departmentName}</p>
          </div>
        </div>
      </td>

      <td className="table-cell">
        <p className="text-xs font-semibold text-ink-700">
          Week {task.week} · {task.dayLabel}
        </p>
        <p className="mt-0.5 text-[10px] text-ink-400">
          Due {task.dueDateShort}
        </p>
      </td>

      <td className="table-cell">
        <StatusBadge status={task.status} />
      </td>

      <td className="table-cell">
        <PriorityBadge priority={task.priority} />
      </td>

      <td className="table-cell">
        {task.qualityScore !== null ? (
          <div>
            <p className="text-xs font-bold text-ink-800">
              {task.qualityScore}
              <span className="text-[10px] font-medium text-ink-400">/100</span>
            </p>
            <p
              className={`mt-0.5 flex items-center gap-1 text-[10px] font-medium ${
                task.onTime ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {task.onTime ? "On-time" : "Terlambat"}
            </p>
          </div>
        ) : task.status === "submitted" ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
            <ShieldCheck className="h-3 w-3" />
            Menunggu review
          </span>
        ) : (
          <span className="text-[10px] text-ink-300">Belum direview</span>
        )}
      </td>

      <td className="table-cell text-right">
        {isAssignee ? (
          task.status === "approved" ? (
            <span className="pill bg-emerald-50 text-emerald-700 ring-emerald-200">
              Approved
            </span>
          ) : (
            <Link
              href={`/weekly?week=${task.week}`}
              onClick={(event) => event.stopPropagation()}
              className="btn-secondary px-3 py-1.5 text-[11px]"
            >
              Input Laporan
            </Link>
          )
        ) : canOpenReview && reviewTask ? (
          <div onClick={(event) => event.stopPropagation()}>
            <ReviewButton
              task={reviewTask}
              open={reviewOpen}
              onOpenChange={setReviewOpen}
            />
          </div>
        ) : (
          <Link
            href="/weekly"
            onClick={(event) => event.stopPropagation()}
            className="text-[10px] font-semibold text-ink-400 hover:text-brand-600"
          >
            Lihat board
          </Link>
        )}
      </td>
    </tr>
  );
}
