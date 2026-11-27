import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JobReciepe | Mechanical Engineering Assessment & Recruitment Portal",
  description:
    "Enterprise AI-powered Mechanical Engineering student assessment, technical examination, and video interview portal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
