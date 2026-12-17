import { getCurrentUser } from "@/lib/auth";
import { getAssignableUsers, getStaff, getTasks } from "@/lib/data";
import { calculateKpi } from "@/lib/kpi";

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const [members, tasks] = await Promise.all([
    user.role === "HOD"
      ? getAssignableUsers(user)
      : getStaff(user).then((rows) =>
          rows.map((row) => ({ ...row, role: "STAFF" as const })),
        ),
    getTasks(user),
  ]);

  const tasksByStaff = new Map<number, typeof tasks>();
  for (const task of tasks) {
    const list = tasksByStaff.get(task.assigneeId) ?? [];
    list.push(task);
    tasksByStaff.set(task.assigneeId, list);
  }

  const header = [
    "Nama",
    "Email",
    "Role",
    "Departemen",
    "Total Tugas",
    "Approved",
    "Completion Rate (%)",
    "On-Time Delivery (%)",
    "Quality Score",
    "Skor Akhir KPI",
  ];

  const rows = members.map((member) => {
    const memberTasks = tasksByStaff.get(member.id) ?? [];
    const kpi = calculateKpi(
      memberTasks.map((task) => ({
        status: task.status,
        onTime: task.onTime,
        qualityScore: task.qualityScore,
      })),
    );

    return [
      member.name,
      member.email,
      member.role === "SPV" ? "SPV" : "STAFF",
      member.departmentName ?? "-",
      kpi.totalTasks,
      kpi.approvedTasks,
      kpi.completionRate.toFixed(1),
      kpi.onTimeRate.toFixed(1),
      kpi.qualityScore.toFixed(1),
      kpi.finalScore.toFixed(1),
    ];
  });

  const csv = `\uFEFF${[header, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")}`;

  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="busops-kpi-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
