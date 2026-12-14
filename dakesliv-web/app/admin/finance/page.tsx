"use client";

import { useEffect, useState } from "react";
import { costsApi, CostEntry, CostSummary, formatKes } from "@/lib/admin-api";

type Tab = "startup" | "recurring";

export default function FinancePage() {
  const [tab, setTab] = useState<Tab>("startup");
  const [entries, setEntries] = useState<CostEntry[] | null>(null);
  const [summary, setSummary] = useState<CostSummary | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newFreq, setNewFreq] = useState("monthly");

  async function refresh() {
    try {
      const [list, sum] = await Promise.all([
        costsApi.list(tab),
        costsApi.summary(),
      ]);
      setEntries(list);
      setSummary(sum);
    } catch { setErr("Couldn't load costs."); }
  }

  useEffect(() => { refresh(); }, [tab]);

  async function handleAdd() {
    if (!newItem.trim() || !newAmount) return;
    try {
      await costsApi.create({
        category: tab,
        item: newItem.trim(),
        amount: parseFloat(newAmount),
        frequency: newFreq,
      });
      setNewItem(""); setNewAmount(""); setNewFreq("monthly"); setShowAdd(false);
      setSuccess('Cost entry added.');
      refresh();
    } catch { setErr("Couldn't add cost."); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this cost entry?")) return;
    try {
      setErr(null);
      setSuccess(null);
      await costsApi.remove(id);
      setSuccess('Item deleted.');
      await refresh();
    } catch (e) {
      setErr(`Couldn't delete: ${e instanceof Error ? e.message : 'unknown error'}`);
      console.error('delete failed:', e);
    }
  }

  return (
    <div>
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Finance</p>
      <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">Cost structure</h1>
      <p className="mt-2 text-sm text-[var(--charcoal-text)]/60">
        PDF §4.1 startup costs + §4.2 recurring operating costs.
      </p>

      {summary && (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-md border border-[var(--paper-line)] bg-white px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider opacity-60">Startup total</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-xl">{formatKes(summary.startupTotal)}</p>
            <p className="text-xs opacity-50">{summary.startupCount} items</p>
          </div>
          <div className="rounded-md border border-[var(--paper-line)] bg-white px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider opacity-60">Monthly recurring</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-xl text-[var(--gold-dim)]">{formatKes(summary.monthlyRecurring)}</p>
            <p className="text-xs opacity-50">{summary.recurringCount} items</p>
          </div>
          <div className="rounded-md border border-[var(--paper-line)] bg-white px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider opacity-60">3-month recurring</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-xl">{formatKes(summary.quarterlyRecurring)}</p>
          </div>
          <div className="rounded-md border border-[var(--paper-line)] bg-white px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider opacity-60">Annual recurring</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-xl">{formatKes(summary.annualRecurring)}</p>
          </div>
        </div>
      )}

      <div className="mt-8 flex gap-2 border-b border-[var(--paper-line)]">
        {(["startup", "recurring"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium transition ${tab === t ? "border-b-2 border-[var(--gold-dim)] text-[var(--gold-dim)]" : "text-[var(--charcoal-text)]/60"}`}>
            {t === "startup" ? "Startup costs" : "Recurring costs"}
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <button onClick={() => setShowAdd(!showAdd)} className="rounded-sm bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--gold-bright)]">+ Add {tab} cost</button>
      </div>

      {showAdd && (
        <div className="mt-3 rounded-md border border-[var(--paper-line)] bg-white p-4 space-y-3">
          <input placeholder="Item name" value={newItem} onChange={(e) => setNewItem(e.target.value)} className="w-full rounded-sm border px-3 py-2 text-sm" />
          <input type="number" placeholder="Amount (KES)" value={newAmount} onChange={(e) => setNewAmount(e.target.value)} className="w-full rounded-sm border px-3 py-2 text-sm" />
          <select value={newFreq} onChange={(e) => setNewFreq(e.target.value)} className="w-full rounded-sm border px-3 py-2 text-sm">
            <option value="one_time">One-time</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
          <button onClick={handleAdd} className="rounded-sm bg-[var(--gold)] px-4 py-2 text-xs font-medium text-[var(--ink)]">Save</button>
        </div>
      )}

      {err && <p className="mt-4 text-sm text-red-700">{err}</p>}
      {success && <p className="mt-4 text-sm text-green-700">{success}</p>}
      {!entries && !err && <p className="mt-8 text-sm opacity-50">Loading…</p>}

      {entries && entries.length === 0 && (
        <p className="mt-8 text-sm opacity-50">No {tab} cost entries yet.</p>
      )}

      {entries && entries.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-md border border-[var(--paper-line)] bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2">Item</th>
                <th className="px-4 py-2">Amount (KES)</th>
                <th className="px-4 py-2">Frequency</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-[var(--paper-line)]">
                  <td className="px-4 py-2">{e.item}</td>
                  <td className="px-4 py-2 font-medium">{formatKes(e.amount)}</td>
                  <td className="px-4 py-2 text-xs opacity-70">{e.frequency.replace("_", " ")}</td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => handleDelete(e.id)} className="text-xs text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-[var(--gold-dim)]/30 bg-[var(--gold)]/5 font-medium">
                <td className="px-4 py-2">Subtotal</td>
                <td className="px-4 py-2 text-[var(--gold-dim)]">
                  {formatKes(entries.reduce((s, e) => s + parseFloat(e.amount), 0).toFixed(2))}
                </td>
                <td className="px-4 py-2"></td>
                <td className="px-4 py-2"></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}