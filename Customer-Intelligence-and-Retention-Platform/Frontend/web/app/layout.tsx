import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Northline Bank | Retention Demo",
  description: "A browser-based banking retention demo with synthetic customer data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="bg-slate-50 text-slate-900 antialiased">{children}</body></html>;
}

