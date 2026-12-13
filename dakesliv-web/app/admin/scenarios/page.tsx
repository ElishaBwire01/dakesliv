"use client";

import { useState } from "react";

type Preset = "conservative" | "base" | "optimistic";

const PRESETS: Record<Preset, { bookingsPerDay: number; avgBookingValue: number; workingDays: number; recurringCosts: number; fuel: number }> = {
  conservative: { bookingsPerDay: 2.5, avgBookingValue: 4200, workingDays: 22, recurringCosts: 24000, fuel: 10000 },
  base:         { bookingsPerDay: 3.5, avgBookingValue: 5500, workingDays: 22, recurringCosts: 27000, fuel: 18000 },
  optimistic:   { bookingsPerDay: 4.5, avgBookingValue: 7200, workingDays: 22, recurringCosts: 30000, fuel: 28000 },
};

export default function ScenariosPage() {
  const [bookingsPerDay, setBookingsPerDay] = useState(3.5);
  const [avgBookingValue, setAvgBookingValue] = useState(5500);
  const [workingDays, setWorkingDays] = useState(22);
  const [recurringCosts, setRecurringCosts] = useState(27000);
  const [fuel, setFuel] = useState(18000);
  const [active, setActive] = useState<Preset>("base");

  function applyPreset(p: Preset) {
    const d = PRESETS[p];
    setBookingsPerDay(d.bookingsPerDay);
    setAvgBookingValue(d.avgBookingValue);
    setWorkingDays(d.workingDays);
    setRecurringCosts(d.recurringCosts);
    setFuel(d.fuel);
    setActive(p);
  }

  const monthlyRevenue = bookingsPerDay * avgBookingValue * workingDays;
  const totalCosts = recurringCosts + fuel;
  const net = monthlyRevenue - totalCosts;
  const margin = monthlyRevenue > 0 ? (net / monthlyRevenue) * 100 : 0;
  const breakEvenBookings = avgBookingValue > 0 ? totalCosts / avgBookingValue : 0;

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Planning</p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">Scenario &amp; break-even</h1>
      <p className="mt-2 text-sm text-[var(--charcoal-text)]/60">Model a month of trading. Figures from DAKESLIV Grooming research report §6.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {(["conservative", "base", "optimistic"] as const).map((p) => (
          <button key={p} onClick={() => applyPreset(p)} className={`rounded-sm border px-4 py-2 text-xs font-medium uppercase tracking-wider transition ${active === p ? "border-[var(--gold-dim)] bg-[var(--gold-dim)]/10 text-[var(--gold-dim)]" : "border-[var(--paper-line)] text-[var(--charcoal-text)]/60 hover:border-[var(--gold-dim)]"}`}>
            {p === "base" ? "Base Case" : p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { label: "Bookings / day", value: bookingsPerDay, set: setBookingsPerDay },
          { label: "Avg booking (KES)", value: avgBookingValue, set: setAvgBookingValue },
          { label: "Working days / month", value: workingDays, set: setWorkingDays },
          { label: "Recurring costs (KES)", value: recurringCosts, set: setRecurringCosts },
          { label: "Fuel / ferry (KES)", value: fuel, set: setFuel },
        ].map((f) => (
          <label key={f.label} className="block">
            <span className="text-xs font-medium text-[var(--charcoal-text)]/70">{f.label}</span>
            <input type="number" value={f.value} onChange={(e) => f.set(Number(e.target.value))} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
          </label>
        ))}
      </div>

      <div className="mt-10 space-y-3 rounded-sm border border-[var(--gold-dim)]/30 bg-[var(--gold)]/5 px-6 py-5 text-sm">
        {[
          ["Gross monthly revenue", `KES ${monthlyRevenue.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`],
          ["Total operating costs", `KES ${totalCosts.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`],
          ["Net contribution", `KES ${net.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`],
          ["Net margin", `${margin.toFixed(1)}%`],
          ["Break-even bookings / month", breakEvenBookings.toFixed(1)],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <span className="text-[var(--charcoal-text)]/70">{label}</span>
            <span className="font-medium text-[var(--gold-dim)]">{value}</span>
          </div>
        ))}
      </div>

      <h2 className="mt-12 font-[family-name:var(--font-display)] text-xl text-[var(--charcoal-text)]">All scenarios side-by-side</h2>
      <div className="mt-4 overflow-hidden rounded-sm border border-[var(--paper-line)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wider text-[var(--charcoal-text)]/60">
            <tr>
              <th className="px-4 py-3">Metric</th>
              <th className="px-4 py-3">Conservative</th>
              <th className="px-4 py-3">Base Case</th>
              <th className="px-4 py-3">Optimistic</th>
            </tr>
          </thead>
          <tbody>
            {(() => {
              const rows = (["conservative", "base", "optimistic"] as const).map((p) => {
                const d = PRESETS[p];
                const rev = d.bookingsPerDay * d.avgBookingValue * d.workingDays;
                const cost = d.recurringCosts + d.fuel;
                const n = rev - cost;
                return { rev, cost, n, margin: rev > 0 ? (n / rev) * 100 : 0, breakEven: d.avgBookingValue > 0 ? cost / d.avgBookingValue : 0 };
              });
              return [
                ["Gross revenue", ...rows.map((r) => `KES ${r.rev.toLocaleString("en-KE")}`)],
                ["Total costs", ...rows.map((r) => `KES ${r.cost.toLocaleString("en-KE")}`)],
                ["Net", ...rows.map((r) => `KES ${r.n.toLocaleString("en-KE")}`)],
                ["Margin", ...rows.map((r) => `${r.margin.toFixed(1)}%`)],
                ["Break-even bookings", ...rows.map((r) => r.breakEven.toFixed(1))],
              ].map((row, i) => (
                <tr key={i} className="border-t border-[var(--paper-line)]">
                  {row.map((cell, j) => (
                    <td key={j} className={`px-4 py-2 ${j === 0 ? "font-medium" : ""}`}>{cell}</td>
                  ))}
                </tr>
              ));
            })()}
          </tbody>
        </table>
      </div>
    </div>
  );
}