import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { UserManagement } from "@/components/user-management";
import { requireUser } from "@/lib/auth";
import { getScopedDepartments } from "@/lib/data";
import { getManagedUsers } from "@/lib/user-management";

export const metadata: Metadata = {
  title: "Manajemen Tim & User",
};

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const user = await requireUser();

  if (user.role !== "HOD" && user.role !== "SPV") {
    redirect("/dashboard");
  }

  const [managedUsers, departments] = await Promise.all([
    getManagedUsers(user),
    getScopedDepartments(user),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="People & Access"
        title="Manajemen Tim & User"
        description={
          user.role === "HOD"
            ? "Kelola akun SPV dan Staff, atur cakupan Sub-Dept di bawah Dept. Business Operation, status aktif, dan reset password dari satu tempat."
            : "Lihat tim Anda dan tambahkan Staff baru pada Sub-Dept yang menjadi tanggung jawab Anda."
        }
      />

      <UserManagement
        initialUsers={managedUsers}
        departments={departments.map((department) => ({
          id: department.id,
          name: department.name,
          code: department.code,
        }))}
        currentRole={user.role}
      />
    </div>
  );
}
