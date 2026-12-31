"use client";

import { ArrowRight, Building2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { saveSession, type Role } from "@/lib/auth";

const roles: { role: Role; label: string; detail: string }[] = [
  { role: "manager", label: "Relationship manager", detail: "Review accounts and save risk assessments" },
  { role: "analyst", label: "Risk analyst", detail: "Explore the portfolio and preview scenarios" },
  { role: "admin", label: "Administrator", detail: "Review the portfolio and save risk assessments" },
];

export default function LoginPage() {
  const router = useRouter();

  function openDemo(role: Role) {
    saveSession(role);
    router.replace("/dashboard");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-white sm:flex sm:items-center sm:justify-center">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-900 md:grid-cols-2">
        <div className="bg-teal-950 px-8 py-12 sm:p-12">
          <Building2 className="mb-10 h-9 w-9 text-teal-300" aria-hidden="true" />
          <p className="text-sm font-medium text-teal-300">Northline Bank · Demo</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">Retention workspace</h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-teal-100">Explore a synthetic banking portfolio, review customers at risk, and compare retention scenarios.</p>
        </div>
        <div className="px-8 py-10 sm:p-12">
          <h2 className="text-xl font-semibold">Choose a demo role</h2>
          <div className="mt-6 space-y-3">
            {roles.map(({ role, label, detail }) => (
              <button key={role} type="button" onClick={() => openDemo(role)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-700 px-4 py-3 text-left hover:border-teal-300 hover:bg-slate-800">
                <span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-slate-300">{detail}</span></span>
                <ArrowRight className="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

