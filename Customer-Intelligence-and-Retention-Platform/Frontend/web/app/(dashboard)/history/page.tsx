"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { history, historyCsv, RISK_LEVELS, type PredictionRecord, type Risk } from "@/lib/demo";

const RISK: Record<Risk, string> = {
  Low: "bg-teal-50 text-teal-800",
  Medium: "bg-amber-50 text-amber-800",
  High: "bg-rose-50 text-rose-700",
};

export default function HistoryPage() {
  const [rows, setRows] = useState<PredictionRecord[] | null>(null);
  const [risk, setRisk] = useState("All");
  const [query, setQuery] = useState("");
  useEffect(() => setRows(history()), []);

  const matching = rows?.filter((row) => {
    const matchesRisk = risk === "All" || row.riskLevel === risk;
    const description = [row.id, row.customer.Geography, row.createdBy].join(" ").toLowerCase();
    return matchesRisk && description.includes(query.trim().toLowerCase());
  });

  function exportHistory() {
    if (!matching?.length) return;
    const url = URL.createObjectURL(new Blob([historyCsv(matching)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "northline-demo-history.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-semibold text-slate-900">Customer history</h1>
          <p className="mt-1 text-sm text-slate-600">Filter and export synthetic customer assessments.</p></div>
        <button type="button" onClick={exportHistory} disabled={!matching?.length}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50">
          <Download className="h-4 w-4" aria-hidden="true" />Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-medium">Search customers
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Customer ID, country, or source" className="w-64 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-medium">Risk level
          <select value={risk} onChange={(event) => setRisk(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
            <option value="All">All risk levels</option>
            {RISK_LEVELS.map((level) => <option key={level}>{level}</option>)}
          </select>
        </label>
        {matching && <p aria-live="polite" className="pb-2 text-sm text-slate-500">{matching.length} results</p>}
      </div>

      {!matching ? <p className="text-sm text-slate-500">Loading history…</p> : matching.length === 0 ? (
        <p className="rounded-xl border bg-white p-5 text-sm text-slate-500">No customers match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{["Customer", "Country", "Age", "Products", "Active", "Probability", "Risk", "Source"].map((label) => (
                <th key={label} scope="col" className="px-4 py-3 font-medium">{label}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matching.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="px-4 py-3 font-medium text-slate-900">{row.id}</th>
                  <td className="px-4 py-3">{row.customer.Geography}</td>
                  <td className="px-4 py-3">{row.customer.Age}</td>
                  <td className="px-4 py-3">{row.customer.NumOfProducts}</td>
                  <td className="px-4 py-3">{row.customer.IsActiveMember ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 tabular-nums">{(row.probability * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3"><span className={"rounded-full px-2.5 py-1 text-xs font-medium " + RISK[row.riskLevel]}>{row.riskLevel}</span></td>
                  <td className="px-4 py-3 text-slate-500">{row.createdBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

