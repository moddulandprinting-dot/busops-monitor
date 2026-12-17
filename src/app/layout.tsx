import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AEI Business Operation | Anemone Educipta Investa",
    template: "%s · AEI Business Operation",
  },
  description:
    "Portal Business Operation dan Franchise Management Anemone Educipta Investa untuk monitoring pekerjaan mingguan, KPI, dan manajemen tim.",
  icons: {
    icon: "/icon.png",
  },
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
