"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Building2, LayoutDashboard, ListChecks, LogOut } from "lucide-react";
import { clearSession } from "@/lib/auth";

const items = [
  { href: "/dashboard", label: "Portfolio overview", icon: LayoutDashboard },
  { href: "/predict", label: "Risk simulator", icon: Activity },
  { href: "/history", label: "Customer history", icon: ListChecks },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <aside className="bg-slate-950 text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col">
      <div className="flex items-center gap-3 px-5 py-5 md:py-7">
        <div className="rounded-xl bg-teal-400/15 p-2 text-teal-300"><Building2 className="h-5 w-5" aria-hidden="true" /></div>
        <div><p className="font-semibold">Northline Bank</p><p className="text-xs text-slate-400">Retention workspace</p></div>
      </div>
      <nav className="flex flex-wrap gap-1 px-3 pb-3 md:block md:flex-1 md:space-y-1">
        {items.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
            className={"flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm md:gap-3 " +
              (pathname === href ? "bg-teal-400/15 text-teal-200" : "text-slate-300 hover:bg-slate-800")}>
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{label}
          </Link>
        ))}
      </nav>
      <button type="button" onClick={() => { clearSession(); router.replace("/login"); }}
        className="m-3 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
        <LogOut className="h-4 w-4" aria-hidden="true" />Switch role
      </button>
    </aside>
  );
}

