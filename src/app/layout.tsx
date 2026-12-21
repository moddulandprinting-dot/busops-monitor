import type { Metadata } from "next";

import { APP_DEPARTMENT, APP_LEGAL_ENTITY, APP_NAME } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} | ${APP_DEPARTMENT}`,
    template: `%s · ${APP_NAME}`,
  },
  description: `Portal ${APP_DEPARTMENT} ${APP_LEGAL_ENTITY} untuk monitoring pekerjaan mingguan, KPI, dan manajemen tim.`,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="font-sans">{children}</body>
    </html>
  );
}
