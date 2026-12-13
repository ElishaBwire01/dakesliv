"use client";

import { useEffect, useState } from "react";
import { staffApiFetch, formatKes } from "@/lib/admin-api";

type RevenueMetrics = {
  bookings: number;
  occupiedHours: number;
  revenue: string;
  revenuePerHour: string;
};

export default function RevenueWidget() {
  const [metrics, setMetrics] = useState<RevenueMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      staffApiFetch<RevenueMetrics>("/bookings/metrics/revenue-per-hour")
        .then((m) => { setMetrics(m); setError(null); })
        .catch(() => setError("Couldn't load metrics"));
    };
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, []);

  if (error) {
    return (
      <div className="rounded-md border border-[var(--paper-line)] bg-white px-5 py-4 text-sm text-[var(--charcoal-text)]/60">
        {error}
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="rounded-md border border-[var(--paper-line)] bg-white px-5 py-4 text-sm text-[var(--charcoal-text)]/50">
        Loading metrics…
      </div>
    );
  }

  const rate = parseFloat(metrics.revenuePerHour);
  const colour =
    rate > 3000 ? "text-green-700" : rate > 2000 ? "text-yellow-700" : "text-red-700";
  const bg =
    rate > 3000 ? "bg-green-50" : rate > 2000 ? "bg-yellow-50" : "bg-red-50";

  return (
    <div className={`rounded-md border border-[var(--paper-line)] ${bg} px-5 py-4`}>
      <p className="font-[family-name:var(--font-label)] text-[10px] tracking-[0.25em] text-[var(--charcoal-text)]/50 uppercase">
        Revenue per occupied hour · this week
      </p>
      <p className={`mt-1 font-[family-name:var(--font-display)] text-3xl ${colour}`}>
        {formatKes(metrics.revenuePerHour)}/hr
      </p>
      <p className="mt-1 text-xs text-[var(--charcoal-text)]/60">
        {metrics.bookings} bookings · {metrics.occupiedHours} hrs · total {formatKes(metrics.revenue)}
      </p>
    </div>
  );
}