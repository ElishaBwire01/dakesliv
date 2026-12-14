"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { apiFetch, fetchService, fetchZones, formatKes, getToken, ApiService, ApiZone } from "@/lib/api";
import { zonesForDay } from "@/lib/schedule";

export default function BookServicePage({ params }: { params: Promise<{ serviceId: string }> }) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [service, setService] = useState<ApiService | null>(null);
  const [zones, setZones] = useState<ApiZone[]>([]);
  const [zoneId, setZoneId] = useState("");
  const [address, setAddress] = useState("");
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [skinConditions, setSkinConditions] = useState("");
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { params.then(({ serviceId }) => setServiceId(serviceId)); }, [params]);

  useEffect(() => {
    if (!serviceId) return;
    if (!getToken()) {
      setLoading(false);
      router.push(`/sign-in?redirect=/book/${serviceId}`);
      return;
    }
    Promise.all([fetchService(serviceId), fetchZones()]).then(([s, z]) => {
      setService(s); setZones(z); setLoading(false);
    });
  }, [serviceId, router]);

  const selectedZone = zones.find((z) => z.id === zoneId) ?? null;
  const total = service && selectedZone ? parseFloat(service.price) + parseFloat(selectedZone.travelFee) : null;

  // 3.2 — area-day warning
  const areaDayWarning = useMemo(() => {
    if (!selectedZone || !date) return null;
    const dayZones = zonesForDay(new Date(`${date}T12:00:00`));
    if (dayZones.includes(selectedZone.name)) return null;
    const served = Object.entries({ Monday: ["Zone 0"], Tuesday: ["Zone 1"], Wednesday: ["Zone 2a"], Thursday: ["Zone 0", "Zone 2b"], Friday: ["Zone 1"], Saturday: ["Zone 0", "Zone 1", "Zone 2a"], Sunday: ["Zone 3"] })
      .filter(([, z]) => (z as string[]).includes(selectedZone.name))
      .map(([d]) => d);
    return `Heads up: ${selectedZone.name} is normally served on ${served.join(", ")}. You can still book — we'll re-route the day if needed.`;
  }, [selectedZone, date]);

  // 3.4 — minimum call-out preview
  const minCheck = useMemo(() => {
    if (!total || !selectedZone) return null;
    const min = parseFloat(selectedZone.minBooking);
    return {
      min,
      total,
      ok: total >= min,
      shortfall: total < min ? min - total : 0,
    };
  }, [total, selectedZone]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceId || !date || !time || !zoneId || !address || !waiverAccepted) return;
    if (minCheck && !minCheck.ok) {
      setError(`Below minimum for ${selectedZone!.name}. You need KES ${minCheck.shortfall.toFixed(0)} more.`);
      return;
    }
    setError(null); setSubmitting(true);
    try {
      const scheduledAt = new Date(`${date}T${time}`).toISOString();
      const booking = await apiFetch<{ id: string }>("/bookings", {
        method: "POST",
        body: JSON.stringify({
          serviceId, zoneId, address, scheduledAt,
          waiverAccepted,
          skinConditions: skinConditions || undefined,
        }),
      });
      router.push(`/pay/${booking.id}`);
    } catch (err) {
      if (err instanceof Error && err.message === "SESSION_EXPIRED") { router.push(`/sign-in?redirect=/book/${serviceId}`); return; }
      setError(err instanceof Error ? err.message : "Couldn't create that booking.");
    } finally { setSubmitting(false); }
  }

  const todayIso = new Date().toISOString().split("T")[0];
  const canSubmit =
    !!date && !!time && !!zoneId && !!address && waiverAccepted &&
    !submitting && (!minCheck || minCheck.ok);

  return (
    <>
      <Header />
      <main className="flex min-h-[70vh] items-center justify-center bg-[var(--paper)] px-6 py-20">
        <div className="w-full max-w-md">
          {loading ? (
            <p className="text-sm text-[var(--charcoal-text)]/50">Loading…</p>
          ) : !service ? (
            <>
              <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Booking</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">We couldn&apos;t find that service</h1>
            </>
          ) : (
            <>
              <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">{service.businessUnit?.name ?? 'Service'}</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">{service.name}</h1>
              <p className="mt-2 text-lg font-medium text-[var(--gold-dim)]">{formatKes(service.price)}</p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <div>
                  <label htmlFor="zone" className="text-xs font-medium text-[var(--charcoal-text)]/70">Service zone</label>
                  <select id="zone" required value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]">
                    <option value="">Select a zone…</option>
                    {zones.map((z) => (<option key={z.id} value={z.id}>{z.name} — {z.label} (+{formatKes(z.travelFee)})</option>))}
                  </select>
                  {selectedZone && (<p className="mt-1 text-xs text-[var(--charcoal-text)]/50">Areas: {selectedZone.areas}. Minimum booking: {formatKes(selectedZone.minBooking)}.</p>)}
                </div>

                <div>
                  <label htmlFor="address" className="text-xs font-medium text-[var(--charcoal-text)]/70">Service address</label>
                  <input id="address" type="text" required placeholder="Estate, house, hotel or villa" value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label htmlFor="date" className="text-xs font-medium text-[var(--charcoal-text)]/70">Date</label>
                    <input id="date" type="date" required min={todayIso} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="time" className="text-xs font-medium text-[var(--charcoal-text)]/70">Time</label>
                    <input id="time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
                  </div>
                </div>

                {areaDayWarning && (
                  <div className="rounded-sm border border-yellow-500/40 bg-yellow-50 px-4 py-3 text-xs text-yellow-900">
                    ⚠️ {areaDayWarning}
                  </div>
                )}

                {total !== null && (
                  <div className="rounded-sm border border-[var(--gold-dim)]/30 bg-[var(--gold)]/5 px-4 py-3 text-sm">
                    <div className="flex justify-between"><span className="text-[var(--charcoal-text)]/70">Service</span><span>{formatKes(service.price)}</span></div>
                    <div className="mt-1 flex justify-between"><span className="text-[var(--charcoal-text)]/70">Travel</span><span>{formatKes(selectedZone!.travelFee)}</span></div>
                    <div className="mt-2 flex justify-between border-t border-[var(--gold-dim)]/30 pt-2 font-medium"><span>Total</span><span className="text-[var(--gold-dim)]">{formatKes(total.toString())}</span></div>
                  </div>
                )}

                {minCheck && !minCheck.ok && (
                  <div className="rounded-sm border border-red-500/40 bg-red-50 px-4 py-3 text-xs text-red-800">
                    ✗ Below minimum for {selectedZone!.name}. You need KES {minCheck.shortfall.toFixed(0)} more (min: {formatKes(minCheck.min.toString())}).
                  </div>
                )}
                {minCheck && minCheck.ok && (
                  <div className="rounded-sm border border-green-500/40 bg-green-50 px-4 py-2 text-xs text-green-800">
                    ✓ Meets {selectedZone!.name} minimum of {formatKes(minCheck.min.toString())}.
                  </div>
                )}

                <div className="rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-sm">
                  <label className="flex items-start gap-2">
                    <input type="checkbox" checked={waiverAccepted} onChange={(e) => setWaiverAccepted(e.target.checked)} className="mt-0.5" />
                    <span className="text-xs text-[var(--charcoal-text)]/70">
                      I accept the <a href="/terms" className="underline">service agreement</a> and acknowledge the treatment-risk waiver.
                    </span>
                  </label>
                  <input type="text" placeholder="Allergies / skin conditions (optional)" value={skinConditions} onChange={(e) => setSkinConditions(e.target.value)} className="mt-3 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-2 text-xs outline-none focus:border-[var(--gold-dim)]" />
                </div>

                {error && <p className="text-xs text-red-700">{error}</p>}

                <button type="submit" disabled={!canSubmit} className="w-full rounded-sm bg-[var(--ink)] px-5 py-3.5 text-sm font-medium text-[var(--gold-bright)] transition hover:bg-[var(--panel)] disabled:opacity-50">
                  {submitting ? "Booking…" : "Continue to payment"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}