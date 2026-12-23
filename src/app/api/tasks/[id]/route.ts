import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { tasks, users } from "@/db/schema";
import { canManageDepartment } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { normalizeTaskPriority, type TaskStatus } from "@/lib/constants";
import { isValidHttpUrl, validateAttachmentDataUrl } from "@/lib/uploads";
import { isValidIsoDate } from "@/lib/utils";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const taskId = Number(params.id);
  if (!Number.isInteger(taskId)) {
    return NextResponse.json({ error: "ID tugas tidak valid." }, { status: 400 });
  }

  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Format request tidak valid." },
      { status: 400 },
    );
  }

  const action = body.action;

  if (action === "update") {
    if (task.assigneeId !== user.id) {
      return NextResponse.json(
        { error: "Hanya pemilik tugas yang dapat memperbarui laporan ini." },
        { status: 403 },
      );
    }

    if (task.status === "approved") {
      return NextResponse.json(
        { error: "Tugas yang sudah approved tidak dapat diubah." },
        { status: 409 },
      );
    }

    const statusValue = typeof body.status === "string" ? body.status : "";
    const allowedStatuses: TaskStatus[] = ["todo", "in_progress", "submitted"];
    if (!allowedStatuses.includes(statusValue as TaskStatus)) {
      return NextResponse.json(
        { error: "Status tugas tidak valid." },
        { status: 400 },
      );
    }
    const status = statusValue as TaskStatus;
    const priority = normalizeTaskPriority(
      typeof body.priority === "string" ? body.priority : task.priority,
    );

    const notes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 5000) : "";

    const linkProvided =
      body.proofLink !== undefined || body.evidenceUrl !== undefined;
    const rawLink =
      typeof body.proofLink === "string"
        ? body.proofLink
        : typeof body.evidenceUrl === "string"
          ? body.evidenceUrl
          : "";
    const proofLink = rawLink.trim();

    const fileProvided = body.evidenceFileUrl !== undefined;
    const evidenceFileUrl =
      typeof body.evidenceFileUrl === "string"
        ? body.evidenceFileUrl.trim()
        : "";
    const evidenceFileName =
      typeof body.evidenceFileName === "string"
        ? body.evidenceFileName.trim().slice(0, 255)
        : "";

    const dueDateValue =
      typeof body.dueDate === "string" ? body.dueDate.trim() : "";
    if (dueDateValue && !isValidIsoDate(dueDateValue)) {
      return NextResponse.json(
        { error: "Format deadline tidak valid (YYYY-MM-DD)." },
        { status: 400 },
      );
    }

    if (proofLink && !isValidHttpUrl(proofLink)) {
      return NextResponse.json(
        { error: "Link bukti harus berupa URL http/https yang valid." },
        { status: 400 },
      );
    }

    if (evidenceFileUrl) {
      const attachmentError = validateAttachmentDataUrl(evidenceFileUrl);
      if (attachmentError) {
        return NextResponse.json(
          { error: `Lampiran bukti: ${attachmentError}` },
          { status: 400 },
        );
      }
    }

    const effectiveLink = linkProvided
      ? proofLink
      : (task.proofLink ?? task.evidenceUrl ?? "");
    const effectiveFile = fileProvided
      ? evidenceFileUrl
      : (task.evidenceFileUrl ?? "");

    if (status === "submitted" && !effectiveLink && !effectiveFile) {
      return NextResponse.json(
        {
          error:
            "Bukti pendukung wajib diisi sebelum submit: unggah file ATAU tempel link bukti.",
        },
        { status: 400 },
      );
    }

    const [updated] = await db
      .update(tasks)
      .set({
        status,
        priority,
        notes: notes || null,
        // evidence_url dipertahankan untuk kompatibilitas data lama.
        proofLink: effectiveLink || null,
        evidenceUrl: effectiveLink || null,
        evidenceFileUrl: effectiveFile || null,
        evidenceFileName: effectiveFile
          ? evidenceFileName || task.evidenceFileName
          : null,
        dueDate: dueDateValue || task.dueDate,
        submittedAt: status === "submitted" ? new Date() : task.submittedAt,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, taskId))
      .returning();

    return NextResponse.json({ ok: true, task: updated });
  }

  if (action === "review") {
    if (user.role !== "HOD" && user.role !== "SPV") {
      return NextResponse.json(
        { error: "Hanya SPV atau HOD yang dapat memvalidasi tugas." },
        { status: 403 },
      );
    }

    if (task.assigneeId === user.id) {
      return NextResponse.json(
        { error: "Anda tidak dapat me-review tugas milik sendiri." },
        { status: 403 },
      );
    }

    const [assignee] = await db
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, task.assigneeId))
      .limit(1);

    if (assignee?.role === "SPV" && user.role !== "HOD") {
      return NextResponse.json(
        { error: "Tugas supervisor hanya dapat divalidasi oleh HOD." },
        { status: 403 },
      );
    }

    if (!(await canManageDepartment(user, task.departmentId))) {
      return NextResponse.json(
        { error: "Tugas ini berada di luar Sub-Dept yang Anda kelola." },
        { status: 403 },
      );
    }

    if (task.status !== "submitted") {
      return NextResponse.json(
        { error: "Hanya tugas berstatus Submitted yang dapat divalidasi." },
        { status: 409 },
      );
    }

    const decision = body.decision;
    if (decision !== "approved" && decision !== "revision") {
      return NextResponse.json(
        { error: "Keputusan review tidak valid." },
        { status: 400 },
      );
    }

    const qualityScore = Number(body.qualityScore);
    if (
      !Number.isInteger(qualityScore) ||
      qualityScore < 0 ||
      qualityScore > 100
    ) {
      return NextResponse.json(
        { error: "Quality score harus bilangan bulat 0–100." },
        { status: 400 },
      );
    }

    if (typeof body.onTime !== "boolean") {
      return NextResponse.json(
        { error: "Status on-time wajib dipilih." },
        { status: 400 },
      );
    }
    const onTime = body.onTime;

    const feedback =
      typeof body.feedback === "string" ? body.feedback.trim().slice(0, 2000) : "";
    if (!feedback) {
      return NextResponse.json(
        { error: "Feedback wajib diisi." },
        { status: 400 },
      );
    }

    const reviewAttachmentUrl =
      typeof body.reviewAttachmentUrl === "string"
        ? body.reviewAttachmentUrl.trim()
        : "";
    const reviewAttachmentName =
      typeof body.reviewAttachmentName === "string"
        ? body.reviewAttachmentName.trim().slice(0, 255)
        : "";

    if (reviewAttachmentUrl) {
      if (reviewAttachmentUrl.startsWith("data:")) {
        const attachmentError = validateAttachmentDataUrl(
          reviewAttachmentUrl,
        );
        if (attachmentError) {
          return NextResponse.json(
            { error: `Lampiran revisi: ${attachmentError}` },
            { status: 400 },
          );
        }
      } else if (!isValidHttpUrl(reviewAttachmentUrl)) {
        return NextResponse.json(
          {
            error:
              "Lampiran revisi harus berupa file terunggah atau URL http/https yang valid.",
          },
          { status: 400 },
        );
      }
    }

    const [updated] = await db
      .update(tasks)
      .set({
        status: decision,
        reviewerId: user.id,
        reviewedAt: new Date(),
        qualityScore,
        onTime,
        feedback,
        reviewAttachmentUrl: reviewAttachmentUrl || null,
        reviewAttachmentName: reviewAttachmentUrl
          ? reviewAttachmentName || "Lampiran revisi"
          : null,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, taskId))
      .returning();

    return NextResponse.json({ ok: true, task: updated });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
}
