"use client";

import { getUser } from "@/lib/auth";

export default function Topbar() {
  const user = getUser();
  return (
    <header className="flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-7">
      <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">Synthetic data</span>
      <div className="text-right">
        <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
        <p className="text-xs capitalize text-slate-500">{user?.role}</p>
      </div>
    </header>
  );
}

