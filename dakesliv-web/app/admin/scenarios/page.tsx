"use client";

import { useState } from "react";

export default function ScenariosPage() {
  const [bookingsPerDay, setBookingsPerDay] = useState(3.5);
  const [avgBookingValue, setAvgBookingValue] = useState(5500);
  const [workingDays, setWorkingDays] = useState(22);
  const [recurringCosts, setRecurringCosts] = useState(46000);
  const [fuel, setFuel] = useState(18000);

  const monthlyRevenue = bookingsPerDay * avgBookingValue * workingDays;
  const totalCosts = recurringCosts + fuel;
  const net = monthlyRevenue - totalCosts;
  const margin = monthlyRevenue > 0 ? (net / monthlyRevenue) * 100 : 0;
  const breakEvenBookings = avgBookingValue > 0 ? totalCosts / avgBookingValue : 0;

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">
        Planning
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">
        Scenario &amp; break-even
      </h1>
      <p className="mt-2 text-sm text-[var(--charcoal-text)]/60">
        Model a month of trading. Figures based on the DAKESLIV Grooming research report.
      </p>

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
            <input
              type="number"
              value={f.value}
              onChange={(e) => f.set(Number(e.target.value))}
              className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]"
            />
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
    </div>
  );
}