"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { staffApiFetch, formatKes } from "@/lib/admin-api";
import { fetchBusinessUnits, fetchZones, ApiBusinessUnit, ApiService, ApiZone } from "@/lib/api";
import { zoneRisks, riskColour } from "@/lib/zone-risks";

export default function WalkInBookingPage() {
  const router = useRouter();
  const [units, setUnits] = useState<ApiBusinessUnit[] | null>(null);
  const [zones, setZones] = useState<ApiZone[]>([]);
  const [selectedService, setSelectedService] = useState<ApiService | null>(null);
  const [zoneId, setZoneId] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "mpesa">("cash");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchBusinessUnits(), fetchZones()]).then(([u, z]) => {
      setUnits(u);
      setZones(z);
    });
  }, []);

  const selectedZone = zones.find((z) => z.id === zoneId) ?? null;
  const total = selectedService && selectedZone
    ? parseFloat(selectedService.price) + parseFloat(selectedZone.travelFee)
    : null;
  const belowMin = total !== null && selectedZone
    ? total < parseFloat(selectedZone.minBooking)
    : false;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !zoneId || !address || !date || !time) return;
    if (belowMin) {
      setError(`Below minimum call-out for ${selectedZone?.name}. Add ${formatKes((parseFloat(selectedZone!.minBooking) - total!).toString())} more.`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const scheduledAt = new Date(`${date}T${time}`).toISOString();
      const booking = await staffApiFetch<{ id: string }>("/bookings/walk-in", {
        method: "POST",
        body: JSON.stringify({
          customerPhone: phone,
          customerName: name || undefined,
          customerEmail: email || undefined,
          serviceId: selectedService.id,
          zoneId,
          address,
          scheduledAt,
        }),
      });

      await staffApiFetch("/payments/walk-in", {
        method: "POST",
        body: JSON.stringify({
          bookingId: booking.id,
          method: payMethod,
        }),
      });

      setSuccess(`Booking created and ${payMethod === "cash" ? "paid in cash" : "recorded"} — confirmed.`);
      setPhone("");
      setName("");
      setEmail("");
      setDate("");
      setTime("");
      setAddress("");
      setZoneId("");
      setSelectedService(null);
    } catch (err) {
      if (err instanceof Error && err.message === "STAFF_SESSION_EXPIRED") {
        router.push("/admin/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Couldn't create that booking — check the details and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const todayIso = new Date().toISOString().split("T")[0];

  return (
    <div className="mx-auto max-w-lg">
      <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">
        Front desk
      </p>
      <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--charcoal-text)]">
        New walk-in booking
      </h1>

      {success && (
        <div className="mt-6 rounded-md border border-green-700/30 bg-green-50 px-5 py-4 text-sm text-green-800">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Service</label>
          <select required value={selectedService?.id ?? ""} onChange={(e) => {
            const all = units?.flatMap((u) => u.services) ?? [];
            setSelectedService(all.find((s) => s.id === e.target.value) ?? null);
          }} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--gold-dim)]">
            <option value="">Select a service…</option>
            {units?.map((unit) => (
              <optgroup key={unit.id} label={unit.name}>
                {unit.services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} — {formatKes(s.price)}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Service zone</label>
          <select required value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--gold-dim)]">
            <option value="">Select a zone…</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.name} — {z.label} (+{formatKes(z.travelFee)})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Address</label>
          <input type="text" required placeholder="Estate, house, hotel or villa" value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Customer phone</label>
            <input type="tel" required placeholder="+2547XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Name (if new)</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Date</label>
            <input type="date" required min={todayIso} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Time</label>
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--gold-dim)]" />
          </div>
        </div>

        {total !== null && (
          <div className="rounded-sm border border-[var(--gold-dim)]/30 bg-[var(--gold)]/5 px-4 py-3 text-sm">
            <div className="flex justify-between"><span className="text-[var(--charcoal-text)]/70">Service</span><span>{formatKes(selectedService!.price)}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-[var(--charcoal-text)]/70">Travel</span><span>{formatKes(selectedZone!.travelFee)}</span></div>
            <div className="mt-2 flex justify-between border-t border-[var(--gold-dim)]/30 pt-2 font-medium"><span>Total</span><span className="text-[var(--gold-dim)]">{formatKes(total.toString())}</span></div>
            {belowMin && <p className="mt-2 text-xs text-red-700">⚠️ Below minimum ({formatKes(selectedZone!.minBooking)}) for {selectedZone!.name}</p>}
          </div>
        )}

        <div>
          <label className="text-xs font-medium text-[var(--charcoal-text)]/70">Payment method</label>
          <div className="mt-1.5 flex gap-3">
            {(["cash", "mpesa"] as const).map((m) => (
              <button type="button" key={m} onClick={() => setPayMethod(m)} className={`flex-1 rounded-sm border px-4 py-2.5 text-sm font-medium transition ${payMethod === m ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold-dim)]" : "border-[var(--paper-line)] text-[var(--charcoal-text)]/60"}`}>
                {m === "cash" ? "Cash" : "M-Pesa (till/paybill)"}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-xs text-red-700">{error}</p>}

        <button type="submit" disabled={submitting || !selectedService || !zoneId || belowMin} className="w-full rounded-sm bg-[var(--ink)] px-5 py-3.5 text-sm font-medium text-[var(--gold-bright)] transition hover:bg-[var(--panel)] disabled:opacity-50">
          {submitting ? "Creating…" : "Create booking & confirm payment"}
        </button>
      </form>
    </div>
  );
}