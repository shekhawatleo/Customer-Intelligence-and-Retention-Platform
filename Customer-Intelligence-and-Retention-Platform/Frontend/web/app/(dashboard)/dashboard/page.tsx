"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, CircleAlert, Users, Wallet } from "lucide-react";
import { RISK_LEVELS, history, type PredictionRecord, type Risk } from "@/lib/demo";

const RISK_STYLE: Record<Risk, { bar: string; badge: string }> = {
  High: { bar: "bg-rose-500", badge: "bg-rose-50 text-rose-700" },
  Medium: { bar: "bg-amber-400", badge: "bg-amber-50 text-amber-800" },
  Low: { bar: "bg-teal-500", badge: "bg-teal-50 text-teal-800" },
};

const currency = new Intl.NumberFormat("en", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const percent = (value: number) => (value * 100).toFixed(1) + "%";

export default function DashboardPage() {
  const [rows, setRows] = useState<PredictionRecord[] | null>(null);
  useEffect(() => setRows(history()), []);
  if (!rows) return <p className="text-sm text-slate-500">Loading demo portfolio…</p>;

  const total = rows.length;
  const highRisk = rows.filter((row) => row.riskLevel === "High");
  const atRiskBalance = highRisk.reduce((sum, row) => sum + row.customer.Balance, 0);
  const queue = highRisk.toSorted((left, right) => right.probability - left.probability).slice(0, 5);
  const metrics = [
    { label: "Customer assessments", value: total, icon: Users },
    { label: "High-risk assessments", value: highRisk.length, icon: CircleAlert },
    { label: "High-risk balances", value: currency.format(atRiskBalance), icon: Wallet },
    { label: "Average churn risk", value: percent(rows.reduce((sum, row) => sum + row.probability, 0) / total), icon: Activity },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-teal-950 p-6 text-white sm:p-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Portfolio overview</h1>
          <p className="mt-2 text-sm text-teal-100">Review the risk profile of your simulated retail banking portfolio.</p>
        </div>
        <Link href="/predict" className="inline-flex items-center gap-2 rounded-lg bg-teal-300 px-4 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-200">
          Simulate a customer <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Portfolio metrics">
        {metrics.map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <Icon className="mb-3 h-5 w-5 text-teal-700" aria-hidden="true" />
            <p className="text-xs font-medium text-slate-600 sm:text-sm">{label}</p>
            <p className="mt-1 break-words text-xl font-semibold tabular-nums text-slate-900 sm:text-2xl">{value}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">Risk distribution</h2>
          <ul className="mt-5 space-y-5">
            {RISK_LEVELS.map((risk) => {
              const count = rows.filter((row) => row.riskLevel === risk).length;
              return (
                <li key={risk}>
                  <div className="mb-2 flex justify-between text-sm"><span>{risk} risk</span><span className="font-medium tabular-nums">{count} · {percent(count / total)}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                    <div className={"h-full rounded-full " + RISK_STYLE[risk].bar} style={{ width: percent(count / total) }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Priority review</h2>
            <Link href="/history" className="text-sm font-medium text-teal-800 hover:underline">View history</Link>
          </div>
          <ul className="mt-4 divide-y divide-slate-100">
            {queue.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div><p className="font-medium text-slate-900">{row.id}</p><p className="text-xs text-slate-500">{row.customer.Geography} · {currency.format(row.customer.Balance)}</p></div>
                <span className={"rounded-full px-2.5 py-1 text-xs font-medium " + RISK_STYLE.High.badge}>{percent(row.probability)} risk</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

