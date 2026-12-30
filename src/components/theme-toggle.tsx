"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";

export function ThemeToggle(){
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  useEffect(()=>setReady(true),[]);
  if (!ready || pathname === "/") return null;
  const dark = resolvedTheme === "dark";
  return <button type="button" onClick={()=>setTheme(dark ? "light" : "dark")} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} className="theme-toggle fixed right-5 top-5 z-50 grid h-10 w-10 place-items-center rounded-full border border-[#ddd9d0] bg-[#fffefa] text-[#6e6d66] shadow-sm transition hover:scale-105 hover:text-[#b77a55]"><span suppressHydrationWarning>{dark ? <Sun size={17}/> : <Moon size={17}/>}</span></button>;
}
