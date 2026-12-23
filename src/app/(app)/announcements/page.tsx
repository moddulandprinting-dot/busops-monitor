import { PageHeader } from "@/components/page-header";
import { AnnouncementBoard } from "@/components/announcement-board";
import { getScopedAnnouncements } from "@/lib/announcements";
import { requireUser } from "@/lib/auth";
import { getScopedDepartments } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const user = await requireUser();
  const [announcements, departments] = await Promise.all([
    getScopedAnnouncements(user),
    getScopedDepartments(user),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Sharing & Masukan Info"
        title="Pengumuman & Masukan Departemen"
        description="Ruang bersama untuk berbagi informasi, pengumuman, dan masukan antar anggota Business Operations. Semua role dapat mengirim, dan postingan baru otomatis tampil di lonceng notifikasi."
      />

      <AnnouncementBoard
        initialAnnouncements={announcements.map((announcement) => ({
          ...announcement,
          createdAt: announcement.createdAt.toISOString(),
        }))}
        departments={departments.map((department) => ({
          id: department.id,
          name: department.name,
        }))}
        currentUser={{
          id: user.id,
          name: user.name,
          role: user.role,
          departmentId: user.departmentId,
          departmentName: user.departmentName,
        }}
      />
    </div>
  );
}
