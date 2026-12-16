import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BusOps Monitor",
    template: "%s · BusOps Monitor",
  },
  description:
    "Sistem monitoring manajemen pekerjaan mingguan dan KPI Divisi Business Operation.",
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
