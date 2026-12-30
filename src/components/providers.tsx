"use client";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import { ThemeProvider } from "next-themes";
import { SessionProvider } from "next-auth/react";
export function Providers({children}:{children:React.ReactNode}) { return <Provider store={store}><SessionProvider><ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>{children}</ThemeProvider></SessionProvider></Provider>; }
