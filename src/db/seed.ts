import { inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  departments,
  spvDepartments,
  tasks,
  users,
  type NewTask,
} from "@/db/schema";
import type { Role, TaskPriority } from "@/lib/constants";
import { hashPassword } from "@/lib/password";
import { getDueDate, getWeekOfMonth } from "@/lib/utils";

import { ensureSchema } from "./ensure-schema";

type DepartmentSeed = { name: string; code: string };

type UserSeed = {
  name: string;
  email: string;
  role: Role;
  title: string;
  department?: string;
  manages?: string[];
};

type TaskTemplate = {
  title: string;
  description: string;
  priority: TaskPriority;
};

const departmentSeeds: DepartmentSeed[] = [
  { name: "Finance", code: "FIN" },
  { name: "Accounting", code: "ACC" },
  { name: "Tax", code: "TAX" },
  { name: "Warehouse", code: "WH" },
];

const userSeeds: UserSeed[] = [
  {
    name: "Bapak Hendra Wijaya",
    email: "hendra.wijaya@corp.id",
    role: "HOD",
    title: "Head of Business Operation",
  },
  {
    name: "Ibu Clarissa Putri",
    email: "clarissa.fin@corp.id",
    role: "SPV",
    title: "Supervisor Finance & Tax",
    department: "Finance",
    manages: ["Finance", "Tax"],
  },
  {
    name: "Bapak Dimas Pratama",
    email: "dimas.acc@corp.id",
    role: "SPV",
    title: "Supervisor Accounting",
    department: "Accounting",
    manages: ["Accounting"],
  },
  {
    name: "Bapak Bagus Santoso",
    email: "bagus.wh@corp.id",
    role: "SPV",
    title: "Supervisor Warehouse",
    department: "Warehouse",
    manages: ["Warehouse"],
  },
  {
    name: "Sari Rahmawati",
    email: "sari.fin@corp.id",
    role: "STAFF",
    title: "Staff Finance",
    department: "Finance",
  },
  {
    name: "Rizky Ramadhan",
    email: "rizky.fin@corp.id",
    role: "STAFF",
    title: "Staff Finance",
    department: "Finance",
  },
  {
    name: "Nadia Kusuma",
    email: "nadia.tax@corp.id",
    role: "STAFF",
    title: "Staff Tax",
    department: "Tax",
  },
  {
    name: "Kevin Tanuwijaya",
    email: "kevin.acc@corp.id",
    role: "STAFF",
    title: "Staff Accounting",
    department: "Accounting",
  },
  {
    name: "Maya Lestari",
    email: "maya.acc@corp.id",
    role: "STAFF",
    title: "Staff Accounting",
    department: "Accounting",
  },
  {
    name: "Mr Angga",
    email: "angga.wh@corp.id",
    role: "STAFF",
    title: "Staff Warehouse",
    department: "Warehouse",
  },
  {
    name: "Mr Ron",
    email: "ron.wh@corp.id",
    role: "STAFF",
    title: "Staff Warehouse",
    department: "Warehouse",
  },
  {
    name: "Mr Rexa",
    email: "rexa.wh@corp.id",
    role: "STAFF",
    title: "Staff Warehouse",
    department: "Warehouse",
  },
];

const templates: Record<string, TaskTemplate[]> = {
  Finance: [
    {
      title: "Rekonsiliasi bank statement BCA",
      description:
        "Cocokkan mutasi rekening koran dengan jurnal penerimaan dan pengeluaran kas.",
      priority: "high",
    },
    {
      title: "Review aging piutang vendor",
      description:
        "Identifikasi invoice jatuh tempo dan koordinasikan follow-up ke vendor.",
      priority: "medium",
    },
    {
      title: "Update cash flow forecast mingguan",
      description:
        "Perbarui proyeksi arus kas 4 minggu ke depan berdasarkan komitmen pembayaran.",
      priority: "high",
    },
    {
      title: "Verifikasi invoice & faktur pajak vendor",
      description:
        "Pastikan nilai invoice, PO, dan faktur pajak sesuai sebelum proses pembayaran.",
      priority: "medium",
    },
    {
      title: "Rekap petty cash operasional",
      description:
        "Hitung saldo petty cash dan lengkapi bukti pengeluaran minggu berjalan.",
      priority: "low",
    },
  ],
  Tax: [
    {
      title: "Rekap PPN masukan & keluaran",
      description:
        "Kompilasi data PPN dari e-Faktur dan lakukan rekonsiliasi dengan jurnal pajak.",
      priority: "high",
    },
    {
      title: "Penyiapan SPT Masa PPh 23",
      description:
        "Lengkapi data pemotongan PPh 23 dan siapkan draft SPT masa sebelum deadline.",
      priority: "high",
    },
    {
      title: "Validasi bukti potong pajak vendor",
      description:
        "Cek kesesuaian bukti potong dengan pembayaran vendor dan arsipkan dokumen.",
      priority: "medium",
    },
    {
      title: "Rekonsiliasi pajak dibayar dimuka",
      description:
        "Cocokkan saldo pajak dibayar dimuka dengan bukti setor dan SPT terakhir.",
      priority: "medium",
    },
    {
      title: "Arsip dokumen e-Faktur",
      description:
        "Rapikan arsip e-Faktur bulanan dan pastikan penamaan dokumen konsisten.",
      priority: "low",
    },
  ],
  Accounting: [
    {
      title: "Closing jurnal harian",
      description:
        "Pastikan seluruh jurnal operasional telah diposting dan tidak ada selisih.",
      priority: "high",
    },
    {
      title: "Rekonsiliasi GL akun persediaan",
      description:
        "Bandingkan saldo GL persediaan dengan laporan gudang dan investigasi selisih.",
      priority: "high",
    },
    {
      title: "Review laporan laba rugi departemen",
      description:
        "Analisis variance biaya dan pendapatan departemen dibandingkan budget.",
      priority: "medium",
    },
    {
      title: "Update master aset tetap",
      description:
        "Perbarui mutasi aset, nilai buku, dan dokumentasi pendukung periode berjalan.",
      priority: "medium",
    },
    {
      title: "Analisis variance biaya operasional",
      description:
        "Buat analisis penyebab variance biaya di atas threshold yang ditetapkan.",
      priority: "low",
    },
  ],
  Warehouse: [
    {
      title: "Stock opname area gudang A",
      description:
        "Lakukan hitung fisik bertahap dan cocokkan dengan kartu stok sistem.",
      priority: "high",
    },
    {
      title: "Cek inbound & outbound barang",
      description:
        "Verifikasi dokumen penerimaan dan pengeluaran barang hari ini.",
      priority: "high",
    },
    {
      title: "Rekap selisih stok harian",
      description:
        "Kumpulkan temuan selisih stok serta usulan tindak lanjut ke SPV.",
      priority: "medium",
    },
    {
      title: "Audit kondisi rak dan bin location",
      description:
        "Cek kebersihan, keamanan, dan akurasi label lokasi penyimpanan.",
      priority: "medium",
    },
    {
      title: "Koordinasi pengiriman ekspedisi",
      description:
        "Siapkan dokumen serah terima dan konfirmasi jadwal picking barang.",
      priority: "medium",
    },
    {
      title: "Update kartu stok material",
      description:
        "Posting mutasi material terbaru dan tandai item yang perlu replenishment.",
      priority: "low",
    },
  ],
};

const currentWeekStatuses = [
  "approved",
  "submitted",
  "in_progress",
  "todo",
  "submitted",
  "revision",
] as const;

export async function seedDatabase(force = false) {
  await ensureSchema();

  if (force) {
    await db.execute(
      sql`TRUNCATE TABLE tasks, spv_departments, users, departments RESTART IDENTITY CASCADE`,
    );
  }

  const insertedDepartments = await db
    .insert(departments)
    .values(departmentSeeds)
    .onConflictDoNothing()
    .returning();

  const allDepartments = await db.select().from(departments);
  const departmentByName = new Map(
    allDepartments.map((department) => [department.name, department]),
  );

  const missingDepartments = departmentSeeds.filter(
    (department) => !departmentByName.has(department.name),
  );
  if (missingDepartments.length > 0) {
    throw new Error(
      `Seed gagal: departemen tidak tersedia (${missingDepartments
        .map((department) => department.name)
        .join(", ")}).`,
    );
  }

  const existingUsers = await db.select().from(users);
  const existingEmails = new Set(existingUsers.map((user) => user.email));
  const missingUserSeeds = userSeeds.filter(
    (user) => !existingEmails.has(user.email),
  );
  const passwordHashes = await Promise.all(
    missingUserSeeds.map(() => hashPassword("123456")),
  );

  const insertedUsers =
    missingUserSeeds.length > 0
      ? await db
          .insert(users)
          .values(
            missingUserSeeds.map((user, index) => ({
              name: user.name,
              email: user.email,
              passwordHash: passwordHashes[index],
              role: user.role,
              title: user.title,
              departmentId: user.department
                ? (departmentByName.get(user.department)?.id ?? null)
                : null,
              mustChangePassword: false,
              isActive: true,
            })),
          )
          .onConflictDoNothing()
          .returning()
      : [];

  const allUsers = await db.select().from(users);

  // Akun demo seed tidak perlu mengganti password. Kolom baru
  // must_change_password bisa saja sudah bernilai true pada database lama,
  // jadi selaraskan kembali untuk email demo yang sudah ada.
  const seededEmails = userSeeds.map((user) => user.email);
  if (
    allUsers.some(
      (user) => user.mustChangePassword && seededEmails.includes(user.email),
    )
  ) {
    await db
      .update(users)
      .set({ mustChangePassword: false })
      .where(inArray(users.email, seededEmails));
  }

  const userByEmail = new Map(allUsers.map((user) => [user.email, user]));

  const missingUsers = userSeeds.filter(
    (user) => !userByEmail.has(user.email),
  );
  if (missingUsers.length > 0) {
    throw new Error(
      `Seed gagal: akun tidak tersedia (${missingUsers
        .map((user) => user.email)
        .join(", ")}).`,
    );
  }

  const hod = userByEmail.get("hendra.wijaya@corp.id");
  if (!hod) throw new Error("Seed HOD gagal dibuat.");

  const spvSeeds = userSeeds.filter(
    (user) => user.role === "SPV" && user.manages?.length,
  );

  const spvDepartmentValues = spvSeeds.flatMap((spvSeed) => {
    const spv = userByEmail.get(spvSeed.email);
    if (!spv) return [];
    return (spvSeed.manages ?? []).flatMap((departmentName) => {
      const department = departmentByName.get(departmentName);
      return department
        ? [{ spvId: spv.id, departmentId: department.id }]
        : [];
    });
  });

  if (spvDepartmentValues.length > 0) {
    await db
      .insert(spvDepartments)
      .values(spvDepartmentValues)
      .onConflictDoNothing();
  }

  const departmentSpv = new Map<string, number>();
  for (const spvSeed of spvSeeds) {
    const spv = userByEmail.get(spvSeed.email);
    if (!spv) continue;
    for (const departmentName of spvSeed.manages ?? []) {
      departmentSpv.set(departmentName, spv.id);
    }
  }

  const [taskCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasks);
  const existingTaskCount = taskCountRow?.count ?? 0;
  const shouldSeedTasks = existingTaskCount === 0;

  const staffSeeds = userSeeds.filter((user) => user.role === "STAFF");
  const currentWeek = getWeekOfMonth();
  const now = new Date();
  const taskRows: NewTask[] = [];

  (shouldSeedTasks ? staffSeeds : []).forEach((staffSeed, staffIndex) => {
    const staff = userByEmail.get(staffSeed.email);
    const department = staffSeed.department
      ? departmentByName.get(staffSeed.department)
      : undefined;
    if (!staff || !department || !staffSeed.department) return;

    const departmentTemplates = templates[staffSeed.department] ?? [];
    const reviewerId = departmentSpv.get(staffSeed.department) ?? hod.id;

    for (let week = 1; week <= 4; week += 1) {
      for (let slot = 0; slot < 2; slot += 1) {
        const template =
          departmentTemplates[
            (staffIndex + week + slot) % departmentTemplates.length
          ];
        if (!template) continue;

        const dayOfWeek = ((staffIndex + week + slot * 2) % 6) + 1;
        const status =
          week < currentWeek
            ? (staffIndex + week + slot) % 7 === 0
              ? "revision"
              : "approved"
            : week > currentWeek
              ? "todo"
              : currentWeekStatuses[
                  (staffIndex * 2 + slot + week) % currentWeekStatuses.length
                ];

        const isReviewed = status === "approved" || status === "revision";
        const isSubmittedOrReviewed =
          isReviewed || status === "submitted";
        const onTime = isReviewed
          ? (staffIndex + week + slot) % 4 !== 0
          : null;
        const qualityScore = isReviewed
          ? status === "approved"
            ? 82 + ((staffIndex * 7 + week * 5 + slot * 3) % 15)
            : 58 + ((staffIndex * 5 + week * 3 + slot * 7) % 18)
          : null;

        const notes =
          status === "in_progress"
            ? "Sedang dikerjakan. Dokumen sumber sudah diterima dan proses verifikasi berjalan."
            : status === "submitted"
              ? "Pekerjaan selesai. Bukti hasil kerja sudah diunggah untuk direview."
              : status === "approved"
                ? "Disetujui. Seluruh lampiran sesuai dengan standar pekerjaan."
                : status === "revision"
                  ? "Perlu perbaikan pada kelengkapan lampiran dan rekonsiliasi angka."
                  : null;

        const evidenceUrl = isSubmittedOrReviewed
          ? `https://drive.corp.id/busops/${department.code.toLowerCase()}/week-${week}-${staffIndex + 1}`
          : null;

        const submittedAt = isSubmittedOrReviewed
          ? new Date(now.getTime() - ((4 - week) * 7 + slot + 1) * 86400000)
          : null;
        const reviewedAt = isReviewed
          ? new Date(now.getTime() - ((4 - week) * 7 + slot) * 86400000)
          : null;

        taskRows.push({
          title: template.title,
          description: template.description,
          status,
          priority: template.priority,
          departmentId: department.id,
          assigneeId: staff.id,
          creatorId: reviewerId,
          week,
          dayOfWeek,
          dueDate: getDueDate(week, dayOfWeek),
          notes,
          evidenceUrl,
          submittedAt,
          reviewedAt,
          reviewerId: isReviewed ? reviewerId : null,
          qualityScore,
          onTime,
          feedback: isReviewed
            ? status === "approved"
              ? "Hasil kerja rapi, angka sudah direkonsiliasi, dan bukti pendukung lengkap."
              : "Mohon lengkapi bukti pendukung dan cek ulang selisih angka sebelum submit kembali."
            : null,
        });
      }
    }
  });

  const insertedTasks =
    taskRows.length > 0
      ? await db
          .insert(tasks)
          .values(taskRows)
          .onConflictDoNothing()
          .returning({ id: tasks.id })
      : [];

  return {
    departments: insertedDepartments.length,
    users: insertedUsers.length,
    tasks: insertedTasks.length,
    skippedTasks: !shouldSeedTasks,
    alreadySeeded:
      insertedDepartments.length === 0 &&
      insertedUsers.length === 0 &&
      insertedTasks.length === 0,
    totals: {
      departments: allDepartments.length,
      users: allUsers.length,
      tasks: existingTaskCount + insertedTasks.length,
    },
  };
}
