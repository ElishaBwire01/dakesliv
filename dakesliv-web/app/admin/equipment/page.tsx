"use client";

import { useEffect, useState } from "react";
import { equipmentApi, Equipment, EquipmentSummary } from "@/lib/admin-api";

function isServicedToday(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
         d.getMonth() === now.getMonth() &&
         d.getDate() === now.getDate();
}

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[] | null>(null);
  const [summary, setSummary] = useState<EquipmentSummary | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("clipper");
  const [newBackup, setNewBackup] = useState(false);

  async function refresh() {
    try {
      const [list, sum] = await Promise.all([equipmentApi.list(), equipmentApi.summary()]);
      setItems(list);
      setSummary(sum);
    } catch { setErr("Couldn't load equipment."); }
  }

  useEffect(() => { refresh(); }, []);

  async function handleAdd() {
    if (!newName.trim()) return;
    try {
      await equipmentApi.create({ name: newName.trim(), type: newType, isBackup: newBackup });
      setNewName(""); setNewType("clipper"); setNewBackup(false); setShowAdd(false);
      refresh();
    } catch { setErr("Couldn't add equipment."); }
  }

  async function handleUnservice(id: string) {
    try {
      setErr(null);
      setSuccess(null);
      const updated = await equipmentApi.unservice(id);
      setSuccess(`${updated.name ?? "Item"} reset - will show as "Mark serviced" again.`);
      await refresh();
    } catch (e) {
      console.error("[Unservice] failed:", e);
      setErr(`Couldn't undo: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
  }

  async function handleService(id: string) {
    try {
      setErr(null);
      setSuccess(null);
      const updated = await equipmentApi.markServiced(id);
      setSuccess(`${updated.name ?? "Item"} marked as serviced - next due ${updated.nextServiceAt ? new Date(updated.nextServiceAt).toLocaleDateString("en-KE") : "TBD"}`);
      await refresh();
    } catch (e) {
      console.error("[Mark serviced] failed:", e);
      setErr(`Couldn't mark as serviced: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  }



  return (
    <div>
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Operations</p>
      <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">Equipment &amp; servicing</h1>
      <p className="mt-2 text-sm text-[var(--charcoal-text)]/60">
        PDF 7.3 - servicing every 2 weeks. At least one fully functional backup clipper at all times.
      </p>

      {summary && (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-md border border-[var(--paper-line)] bg-white px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-[var(--charcoal-text)]/50">Active items</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl">{summary.total}</p>
          </div>
          <div className="rounded-md border border-green-500/30 bg-green-50 px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-green-700/70">OK</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-green-800">{summary.ok}</p>
          </div>
          <div className="rounded-md border border-yellow-500/30 bg-yellow-50 px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-yellow-700/70">Due soon</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-yellow-800">{summary.due}</p>
          </div>
          <div className={`rounded-md border px-4 py-3 ${summary.overdue > 0 ? "border-red-500/30 bg-red-50" : "border-[var(--paper-line)] bg-white"}`}>
            <p className={`text-[10px] uppercase tracking-wider ${summary.overdue > 0 ? "text-red-700/70" : "text-[var(--charcoal-text)]/50"}`}>Overdue</p>
            <p className={`mt-1 font-[family-name:var(--font-display)] text-2xl ${summary.overdue > 0 ? "text-red-800" : ""}`}>{summary.overdue}</p>
          </div>
        </div>
      )}

      {summary && !summary.hasBackup && (
        <div className="mt-4 rounded-md border border-red-500/40 bg-red-50 px-4 py-3 text-sm text-red-800">
          (!)  No active backup clipper  PDF 7.3 requires at least one.
        </div>
      )}

      <div className="mt-6 flex justify-between items-center">
        <h2 className="font-[family-name:var(--font-display)] text-xl">Inventory</h2>
        <button onClick={() => setShowAdd(!showAdd)} className="rounded-sm bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--gold-bright)]">+ Add equipment</button>
      </div>

      {showAdd && (
        <div className="mt-4 rounded-md border border-[var(--paper-line)] bg-white p-4 space-y-3">
          <input placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full rounded-sm border px-3 py-2 text-sm" />
          <select value={newType} onChange={(e) => setNewType(e.target.value)} className="w-full rounded-sm border px-3 py-2 text-sm">
            <option value="clipper">Clipper</option>
            <option value="trimmer">Trimmer</option>
            <option value="steriliser">Steriliser</option>
            <option value="razor">Razor</option>
            <option value="other">Other</option>
          </select>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={newBackup} onChange={(e) => setNewBackup(e.target.checked)} /> Backup unit</label>
          <button onClick={handleAdd} className="rounded-sm bg-[var(--gold)] px-4 py-2 text-xs font-medium text-[var(--ink)]">Save</button>
        </div>
      )}

      {err && <p className="mt-4 text-sm text-red-700">{err}</p>}
      {success && <p className="mt-4 text-sm text-green-700">{success}</p>}
      {!items && !err && <p className="mt-8 text-sm opacity-50">Loading</p>}

      {items && items.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-md border border-[var(--paper-line)] bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Last serviced</th>
                <th className="px-4 py-2">Next due</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.filter((i) => i.isActive).map((it) => (
                <tr key={it.id} className="border-t border-[var(--paper-line)]">
                  <td className="px-4 py-2">
                    {it.name}
                    {it.isBackup && <span className="ml-2 rounded bg-yellow-100 px-1.5 py-0.5 text-[10px] uppercase text-yellow-800">Backup</span>}
                  </td>
                  <td className="px-4 py-2 text-xs opacity-70">{it.type}</td>
                  <td className="px-4 py-2 text-xs">{it.lastServicedAt ? new Date(it.lastServicedAt).toLocaleDateString("en-KE") : ""}</td>
                  <td className="px-4 py-2 text-xs">{it.nextServiceAt ? new Date(it.nextServiceAt).toLocaleDateString("en-KE") : ""}</td>
                  <td className="px-4 py-2">
                    {it.status === "overdue" && <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">Overdue</span>}
                    {it.status === "due" && <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-800">Due soon</span>}
                    {it.status === "ok" && <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">OK</span>}
                  </td>
                  <td className="px-4 py-2">
                    {isServicedToday(it.lastServicedAt) ? (
                    <button onClick={() => handleUnservice(it.id)} className="rounded-sm border border-green-500/40 bg-green-50 px-2 py-1 text-xs text-green-800 hover:bg-green-100" title="Click to undo - reset servicing">Serviced </button>
                  ) : (
                    <button onClick={() => handleService(it.id)} className="rounded-sm border border-[var(--gold-dim)] px-2 py-1 text-xs text-[var(--gold-dim)]">Mark serviced</button>
                  )}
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
