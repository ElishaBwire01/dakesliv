"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { hygieneApi, HygieneSummary } from "@/lib/admin-api";

export default function HygieneWidget() {
  const [summary, setSummary] = useState<HygieneSummary | null>(null);

  useEffect(() => {
    hygieneApi.summary().then(setSummary).catch(() => {});
  }, []);

  if (!summary) return null;

  const allDone = summary.total > 0 && summary.signed === summary.total;
  const bg = allDone ? "bg-green-50" : summary.overdue > 0 ? "bg-red-50" : "bg-yellow-50";
  const fg = allDone ? "text-green-800" : summary.overdue > 0 ? "text-red-800" : "text-yellow-800";

  return (
    <Link
      href="/admin/hygiene"
      className={`block rounded-md border border-[var(--paper-line)] ${bg} px-5 py-4 transition hover:shadow-sm`}
    >
      <p className="font-[family-name:var(--font-label)] text-[10px] tracking-[0.25em] uppercase opacity-70">
        Hygiene · today
      </p>
      <p className={`mt-1 font-[family-name:var(--font-display)] text-2xl ${fg}`}>
        {summary.signed} / {summary.total} signed off
      </p>
      {summary.overdue > 0 && (
        <p className="mt-1 text-xs text-red-700">⚠️ {summary.overdue} overdue</p>
      )}
      {allDone && <p className="mt-1 text-xs text-green-700">✓ All clear</p>}
    </Link>
  );
}