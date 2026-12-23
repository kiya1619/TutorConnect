import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Header from "@/components/Header";
import SystemToast from "@/components/SystemToast";

export const metadata: Metadata = {
  title: "አስተማሪ ለልጄ",
  description:
    "Connecting families with qualified tutors.",
  icons: {
    icon: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Header />
        <Suspense fallback={null}>
          <SystemToast />
        </Suspense>

        <div className="app-content">
          <main>{children}</main>

          <footer className="mx-auto mt-16 max-w-7xl border-t border-slate-200 px-5 py-8 text-center text-sm text-slate-500">
            © {new Date().getFullYear()} አስተማሪ ለልጄ.
            All rights reserved.
          </footer>
        </div>
      </body>
    </html>
  );
}
