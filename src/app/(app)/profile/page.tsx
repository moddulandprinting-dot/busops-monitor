import { PageHeader } from "@/components/page-header";
import { ProfileEditor } from "@/components/profile-editor";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div>
      <PageHeader
        eyebrow="Akun Saya"
        title="Edit Profil"
        description="Kelola foto profil, nama tampilan, dan password akun Anda. Perubahan avatar langsung tampil di sidebar dan topbar."
      />

      <ProfileEditor
        user={{
          name: user.name,
          email: user.email,
          roleLabel: ROLE_LABELS[user.role],
          title: user.title,
          departmentName: user.departmentName,
          avatarUrl: user.avatarUrl,
        }}
      />
    </div>
  );
}
