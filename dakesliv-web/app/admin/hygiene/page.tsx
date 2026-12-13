"use client";

import { useEffect, useState } from "react";
import { hygieneApi, HygieneRow, HygieneSummary, formatKes } from "@/lib/admin-api";

export default function HygienePage() {
  const [rows, setRows] = useState<HygieneRow[] | null>(null);
  const [summary, setSummary] = useState<HygieneSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const [r, s] = await Promise.all([hygieneApi.listToday(), hygieneApi.summary()]);
      setRows(r);
      setSummary(s);
    } catch {
      setError("Couldn't load hygiene data.");
    }
  }

  useEffect(() => { refresh(); }, []);

  return (
    <div>
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">
        Compliance
      </p>
      <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">
        Hygiene &amp; sterilisation
      </h1>
      <p className="mt-2 text-sm text-[var(--charcoal-text)]/60">
        Sign off each booking&apos;s hygiene protocols after every visit (§7.1 of the operating report).
      </p>

      {summary && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-md border border-[var(--paper-line)] bg-white px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-[var(--charcoal-text)]/50">Today</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">{summary.total}</p>
          </div>
          <div className="rounded-md border border-green-500/30 bg-green-50 px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-green-700/70">Signed off</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-green-800">{summary.signed}</p>
          </div>
          <div className={`rounded-md border px-4 py-3 ${summary.overdue > 0 ? "border-red-500/30 bg-red-50" : "border-yellow-500/30 bg-yellow-50"}`}>
            <p className={`text-[10px] uppercase tracking-wider ${summary.overdue > 0 ? "text-red-700/70" : "text-yellow-700/70"}`}>Pending</p>
            <p className={`mt-1 font-[family-name:var(--font-display)] text-2xl ${summary.overdue > 0 ? "text-red-800" : "text-yellow-800"}`}>
              {summary.pending}
              {summary.overdue > 0 && <span className="ml-2 text-xs">({summary.overdue} overdue)</span>}
            </p>
          </div>
        </div>
      )}

      {error && <p className="mt-6 text-sm text-red-700">{error}</p>}

      {!rows && !error && <p className="mt-8 text-sm text-[var(--charcoal-text)]/50">Loading…</p>}

      {rows && rows.length === 0 && (
        <p className="mt-8 text-sm text-[var(--charcoal-text)]/50">Nothing scheduled for today.</p>
      )}

      {rows && rows.length > 0 && (
        <div className="mt-8 space-y-4">
          {rows.map((row) => (
            <HygieneCard key={row.booking.id} row={row} onSaved={refresh} />
          ))}
        </div>
      )}
    </div>
  );
}

function HygieneCard({ row, onSaved }: { row: HygieneRow; onSaved: () => void }) {
  const { booking, hygieneLog, overdue } = row;
  const [blades, setBlades] = useState(1);
  const [sterilised, setSterilised] = useState(true);
  const [sealed, setSealed] = useState(true);
  const [towels, setTowels] = useState(true);
  const [preVisit, setPreVisit] = useState(true);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true); setErr(null);
    try {
      await hygieneApi.signOff({
        bookingId: booking.id,
        bladesUsed: blades,
        sterilised, sealedCases: sealed, freshTowels: towels, preVisitCheck: preVisit,
        notes: notes || undefined,
      });
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save.");
    } finally { setSaving(false); }
  }

  const signed = !!hygieneLog;
  const time = new Date(booking.scheduledAt).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`rounded-md border bg-white px-5 py-4 ${overdue ? "border-red-500/40" : signed ? "border-green-500/30" : "border-[var(--paper-line)]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--charcoal-text)]">
            {time} · {booking.service?.name}
          </p>
          <p className="mt-0.5 text-xs text-[var(--charcoal-text)]/60">
            {booking.user?.name} · {booking.user?.phone} · {booking.address}
            {booking.zone && ` · ${booking.zone.name} (${booking.zone.label})`}
          </p>
        </div>
        {overdue && (
          <span className="rounded bg-red-100 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-red-800">
            ⚠️ Overdue
          </span>
        )}
        {signed && (
          <span className="rounded bg-green-100 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-green-800">
            ✓ Signed
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
        <label className="flex items-center gap-2 text-xs">
          <span className="text-[var(--charcoal-text)]/70">Blades used</span>
          <input type="number" min={1} value={blades} onChange={(e) => setBlades(Number(e.target.value))} disabled={signed} className="w-16 rounded-sm border border-[var(--paper-line)] px-2 py-1 text-xs" />
        </label>
        {[
          ["Sterilised (portable steriliser / UV)", sterilised, setSterilised, hygieneLog?.sterilised],
          ["Sealed, labelled tool cases", sealed, setSealed, hygieneLog?.sealedCases],
          ["Fresh towels (60°C laundered)", towels, setTowels, hygieneLog?.freshTowels],
          ["Pre-visit check (ventilation / skin)", preVisit, setPreVisit, hygieneLog?.preVisitCheck],
        ].map(([label, value, setter, saved]: any) => (
          <label key={label} className="flex items-start gap-2 text-xs">
            <input type="checkbox" checked={signed ? !!saved : value} onChange={(e) => setter(e.target.checked)} disabled={signed} className="mt-0.5" />
            <span className="text-[var(--charcoal-text)]/70">{label}</span>
          </label>
        ))}
      </div>

      {!signed && (
        <>
          <textarea
            placeholder="Notes (optional) — e.g. hypoallergenic products used"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="mt-3 w-full rounded-sm border border-[var(--paper-line)] px-3 py-2 text-xs"
          />
          {err && <p className="mt-2 text-xs text-red-700">{err}</p>}
          <button
            onClick={handleSave}
            disabled={saving}
            className="mt-3 rounded-sm bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--gold-bright)] hover:bg-[var(--panel)] disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save sign-off"}
          </button>
        </>
      )}

      {signed && (
        <p className="mt-3 text-xs text-green-700">
          ✓ Signed off {new Date(hygieneLog!.createdAt).toLocaleString("en-KE")}
          {hygieneLog!.notes ? ` — "${hygieneLog!.notes}"` : ""}
        </p>
      )}
    </div>
  );
}