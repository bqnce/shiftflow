"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#f9fafc] text-slate-900 selection:bg-[#d7e5f4] selection:text-slate-950">
      {/* Finom világoskék háttérfény, mint a landing tetején */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_65%_55%_at_50%_-10%,rgba(77,119,168,0.13),transparent_70%)]"
      />

      {/* Lebegő, lekerekített felső sáv */}
      <div className="relative z-10 px-4 pt-5 sm:pt-6">
        <header className="mx-auto flex h-14 max-w-4xl items-center justify-between rounded-full border border-slate-200/80 bg-white/85 px-2.5 pl-4 shadow-[0_8px_30px_rgb(15,23,42,0.05)] backdrop-blur-md">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-opacity duration-200 ease-out hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4d77a8] text-white shadow-xs transition-transform duration-200 ease-out group-hover:scale-105">
              <CalendarClock className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              ShiftFlow
            </span>
          </Link>

          <Link
            href="/"
            className="group inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-slate-600 transition-all duration-200 ease-out hover:bg-slate-100 hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
            Vissza a főoldalra
          </Link>
        </header>
      </div>

      {/* Középre igazított űrlapkártya */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-[430px] rounded-3xl border border-slate-200/85 bg-white p-7 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.10)] sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {subtitle}
            </p>
          </div>

          {children}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
            {footer}
          </div>
        </div>
      </main>
    </div>
  );
}