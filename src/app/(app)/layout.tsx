import { AppSidebar } from "@/components/app-sidebar";
import { Topbar } from "@/components/topbar";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  if (user.mustChangePassword) {
    redirect("/set-password");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AppSidebar user={user} />
      <div className="lg:pl-72">
        <Topbar user={user} />
        <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
