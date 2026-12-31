"use client";

import { useState } from "react";
import { predict, SCENARIOS, type CustomerFeatures, type PredictionOut } from "@/lib/demo";
import { getUser } from "@/lib/auth";

const ACTION = {
  High: "Schedule a relationship-manager review.",
  Medium: "Review engagement and relevant account offers.",
  Low: "Continue routine monitoring.",
};

const NUMBER_FIELDS = [
  { name: "Balance", label: "Balance (€)", min: 0, step: "0.01" },
  { name: "Tenure", label: "Tenure (years)", min: 0, max: 10 },
  { name: "NumOfProducts", label: "Bank products", min: 1, max: 4 },
] as const;

export default function PredictPage() {
  const [scenario, setScenario] = useState(0);
  const [result, setResult] = useState<PredictionOut | null>(null);
  const [error, setError] = useState("");
  const role = getUser()?.role;
  const canWrite = role === "manager" || role === "admin";
  const profile = SCENARIOS[scenario].customer;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const customer: CustomerFeatures = {
      ...profile,
      Geography: values.get("Geography") as CustomerFeatures["Geography"],
      Balance: Number(values.get("Balance")),
      Tenure: Number(values.get("Tenure")),
      NumOfProducts: Number(values.get("NumOfProducts")),
      HasCrCard: Number(values.has("HasCrCard")),
      IsActiveMember: Number(values.has("IsActiveMember")),
    };
    setResult(null);
    setError("");
    try {
      setResult(predict(customer, canWrite));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Simulation failed.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Risk simulator</h1>
        <p className="mt-1 text-sm text-slate-600">Choose a synthetic profile and adjust the account details for an illustrative risk estimate.</p>
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Customer scenarios">
        {SCENARIOS.map(({ name }, index) => (
          <button key={name} type="button" aria-pressed={scenario === index}
            onClick={() => { if (scenario !== index) { setScenario(index); setResult(null); setError(""); } }}
            className={"rounded-lg border px-3 py-2 text-sm font-medium " +
              (scenario === index ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-200 bg-white hover:bg-slate-50")}>
            {name}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <form key={scenario} onSubmit={submit} onChange={() => { setResult(null); setError(""); }}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Account details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">Country
              <select name="Geography" defaultValue={profile.Geography} className="rounded-lg border border-slate-300 px-3 py-2">
                {["France", "Germany", "Spain"].map((country) => <option key={country}>{country}</option>)}
              </select>
            </label>
            {NUMBER_FIELDS.map(({ name, label, ...limits }) => (
              <label key={name} className="grid gap-1 text-sm font-medium">{label}
                <input type="number" name={name} required defaultValue={profile[name]} {...limits}
                  className="min-w-0 rounded-lg border border-slate-300 px-3 py-2" />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="IsActiveMember" defaultChecked={Boolean(profile.IsActiveMember)} className="accent-teal-700" />Active customer</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="HasCrCard" defaultChecked={Boolean(profile.HasCrCard)} className="accent-teal-700" />Has credit card</label>
          </div>
          <button type="submit" className="rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-900">
            {canWrite ? "Simulate and save" : "Preview risk"}
          </button>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        </form>

        <section className="rounded-xl bg-teal-950 p-5 text-white" aria-live="polite">
          <h2 className="text-lg font-semibold">Simulated result</h2>
          {result ? (
            <div className="mt-4 space-y-3">
              <p className="text-4xl font-semibold tabular-nums">{(result.probability * 100).toFixed(1)}%</p>
              <p className="text-sm font-medium text-teal-200">{result.riskLevel} risk</p>
              <p className="text-sm">{ACTION[result.riskLevel]}</p>
              {canWrite && <p className="text-xs text-teal-200">Saved to history in this browser.</p>}
            </div>
          ) : <p className="mt-3 text-sm text-teal-100">Run a scenario to see its estimated risk.</p>}
        </section>
      </div>
    </div>
  );
}

