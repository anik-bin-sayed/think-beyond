import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-toggle";
export const metadata: Metadata = { title: "Think Beyond — Think freely. Share deeply.", description: "A thoughtful community for the things that matter." };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en" suppressHydrationWarning><body><Providers><ThemeToggle/>{children}</Providers></body></html>; }
