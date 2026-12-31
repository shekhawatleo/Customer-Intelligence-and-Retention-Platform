import { getUser } from "./auth";

export type CustomerFeatures = {
  CreditScore: number;
  Geography: "France" | "Germany" | "Spain";
  Gender: "Male" | "Female";
  Age: number;
  Tenure: number;
  Balance: number;
  NumOfProducts: number;
  HasCrCard: number;
  IsActiveMember: number;
  EstimatedSalary: number;
};

export type Risk = "Low" | "Medium" | "High";
export type PredictionOut = { probability: number; riskLevel: Risk };
export type PredictionRecord = PredictionOut & {
  id: string;
  customer: CustomerFeatures;
  createdAt: string;
  createdBy: string;
};

export const SCENARIOS = [
  {
    name: "Inactive customer",
    customer: {
      CreditScore: 575, Geography: "Germany", Gender: "Male", Age: 47, Tenure: 1,
      Balance: 125000, NumOfProducts: 1, HasCrCard: 0, IsActiveMember: 0, EstimatedSalary: 64000,
    },
  },
  {
    name: "New relationship",
    customer: {
      CreditScore: 660, Geography: "Spain", Gender: "Female", Age: 37, Tenure: 1,
      Balance: 36000, NumOfProducts: 1, HasCrCard: 1, IsActiveMember: 1, EstimatedSalary: 52000,
    },
  },
  {
    name: "Established customer",
    customer: {
      CreditScore: 745, Geography: "France", Gender: "Female", Age: 51, Tenure: 8,
      Balance: 71000, NumOfProducts: 2, HasCrCard: 1, IsActiveMember: 1, EstimatedSalary: 81000,
    },
  },
] satisfies { name: string; customer: CustomerFeatures }[];

export const RISK_LEVELS: Risk[] = ["High", "Medium", "Low"];
const STORAGE_PREFIX = "churn-demo-prediction:";

export function score(customer: CustomerFeatures): PredictionOut {
  const { IsActiveMember, NumOfProducts, Tenure, Balance, HasCrCard } = customer;
  const score = 0.10 + (1 - IsActiveMember) * 0.30
    + (NumOfProducts === 1 ? 0.20 : 0)
    + (NumOfProducts >= 3 ? 0.13 : 0)
    + (1 - Math.min(Tenure, 6) / 6) * 0.16
    + Math.min(Balance / 150000, 1) * 0.14
    + (1 - HasCrCard) * 0.04;
  const probability = Math.round(score * 1000) / 1000;
  return {
    probability,
    riskLevel: probability >= 0.68 ? "High" : probability >= 0.36 ? "Medium" : "Low",
  };
}

const sampleRecords: PredictionRecord[] = Array.from({ length: 24 }, (_, index) => {
  const { customer: profile } = SCENARIOS[index % SCENARIOS.length];
  const customer: CustomerFeatures = {
    ...profile,
    Balance: profile.Balance + (index % 8) * 3200,
    Age: profile.Age + (index % 9) - 4,
  };
  return {
    id: "DEMO-" + String(1001 + index),
    customer,
    ...score(customer),
    createdAt: new Date(Date.UTC(2026, 11, 30 - index)).toISOString(),
    createdBy: "Demo portfolio",
  };
});

export function history(): PredictionRecord[] {
  const saved: PredictionRecord[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(STORAGE_PREFIX)) continue;
    try {
      const record: PredictionRecord | null = JSON.parse(localStorage.getItem(key) ?? "null");
      if (record?.id && record.customer && RISK_LEVELS.includes(record.riskLevel)) saved.push(record);
    } catch {
      // A damaged browser entry can be skipped while the rest of history remains available.
    }
  }
  return [...saved, ...sampleRecords].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function predict(customer: CustomerFeatures, save: boolean): PredictionOut {
  const result = score(customer);
  if (save) {
    const user = getUser();
    if (!user || user.role === "analyst") throw new Error("Choose a manager or admin to save a result.");
    const record: PredictionRecord = {
      id: "DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
      customer,
      ...result,
      createdAt: new Date().toISOString(),
      createdBy: user.name,
    };
    localStorage.setItem(STORAGE_PREFIX + record.id, JSON.stringify(record));
  }
  return result;
}

export function historyCsv(rows: PredictionRecord[]): string {
  const header = "Customer,Country,Age,Products,Active,Probability (%),Risk,Date,Source";
  const records = rows.map(({ id, customer, probability, riskLevel, createdAt, createdBy }) => [
    id, customer.Geography, customer.Age, customer.NumOfProducts,
    customer.IsActiveMember ? "Yes" : "No", (probability * 100).toFixed(1),
    riskLevel, createdAt, createdBy,
  ].map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(","));
  return [header, ...records].join("\r\n");
}

