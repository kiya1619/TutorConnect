import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import SystemToast from "@/components/SystemToast";

export const metadata: Metadata = {
  title: "TutorConnect",
  description:
    "Connecting families with qualified tutors.",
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
        <SystemToast />

        <main>{children}</main>

        <footer className="mx-auto mt-16 max-w-7xl border-t border-slate-200 px-5 py-8 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} TutorConnect.
          All rights reserved.
        </footer>
      </body>
    </html>
  );
}
