"use client";

import { useEffect, useState } from "react";
import { recurringApi, RecurringBooking, formatKes } from "@/lib/admin-api";

export default function RecurringPage() {
  const [rows, setRows] = useState<RecurringBooking[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function refresh() {
    try {
      const r = await recurringApi.list();
      setRows(r);
    } catch { setErr("Couldn't load recurring bookings."); }
  }

  useEffect(() => { refresh(); }, []);

  async function pause(id: string) {
    try { await recurringApi.setRecurring(id, false); refresh(); }
    catch { setErr("Couldn't pause."); }
  }

  return (
    <div>
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Operations</p>
      <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">Recurring clients</h1>
      <p className="mt-2 text-sm text-[var(--charcoal-text)]/60">
        PDF §3f — base-load clients on fortnightly or monthly schedules.
      </p>

      {err && <p className="mt-6 text-sm text-red-700">{err}</p>}
      {!rows && !err && <p className="mt-8 text-sm opacity-50">Loading…</p>}

      {rows && rows.length === 0 && (
        <div className="mt-8 rounded-md border border-[var(--paper-line)] bg-white px-5 py-6 text-center">
          <p className="text-sm text-[var(--charcoal-text)]/60">No recurring clients yet.</p>
          <p className="mt-2 text-xs text-[var(--charcoal-text)]/40">
            To add one: go to a confirmed booking on <code>/admin</code> and mark it recurring.
          </p>
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className="mt-8 overflow-hidden rounded-md border border-[var(--paper-line)] bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2">Client</th>
                <th className="px-4 py-2">Service</th>
                <th className="px-4 py-2">Zone</th>
                <th className="px-4 py-2">Rule</th>
                <th className="px-4 py-2">Next visit</th>
                <th className="px-4 py-2">Value</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-t border-[var(--paper-line)]">
                  <td className="px-4 py-2">
                    <p className="font-medium">{b.user?.name ?? "—"}</p>
                    <p className="text-xs opacity-60">{b.user?.phone}</p>
                  </td>
                  <td className="px-4 py-2">{b.service?.name}</td>
                  <td className="px-4 py-2 text-xs">{b.zone?.name ?? "—"}</td>
                  <td className="px-4 py-2 text-xs uppercase">{b.recurrenceRule?.replace("_", " ") ?? "—"}</td>
                  <td className="px-4 py-2 text-xs">
                    {new Date(b.scheduledAt).toLocaleDateString("en-KE")}
                  </td>
                  <td className="px-4 py-2 font-medium text-[var(--gold-dim)]">
                    {formatKes(b.service?.price ?? "0")}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => pause(b.id)} className="text-xs text-red-600 hover:underline">Pause</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}