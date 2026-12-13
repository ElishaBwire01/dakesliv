"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { apiFetch, formatKes, getToken, ApiBooking, ApiPayment } from "@/lib/api";

type Stage = "loading" | "ready" | "waiting" | "confirmed" | "error";

type ApiBookingWithTravel = ApiBooking & {
  travelFee?: string;
  address?: string;
  zone?: { name: string; label: string };
};

export default function PayBookingPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const router = useRouter();
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [booking, setBooking] = useState<ApiBookingWithTravel | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [payment, setPayment] = useState<ApiPayment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { params.then(({ bookingId }) => setBookingId(bookingId)); }, [params]);

  useEffect(() => {
    if (!bookingId) return;
    if (!getToken()) { router.push(`/sign-in?redirect=/pay/${bookingId}`); return; }
    apiFetch<ApiBookingWithTravel>(`/bookings/${bookingId}`)
      .then((b) => { setBooking(b); setStage("ready"); })
      .catch(() => setStage("error"));
  }, [bookingId, router]);

  useEffect(() => {
    if (stage !== "waiting" || !payment) return;
    const interval = setInterval(async () => {
      try {
        const updated = await apiFetch<ApiPayment>(`/payments/${payment.id}`);
        if (updated.status === "confirmed") { setPayment(updated); setStage("confirmed"); clearInterval(interval); }
        else if (updated.status === "failed") { setError("The payment didn't go through. Please try again."); setStage("ready"); clearInterval(interval); }
      } catch {}
    }, 3000);
    return () => clearInterval(interval);
  }, [stage, payment]);

  async function handlePay() {
    if (!bookingId || !booking) return;
    setError(null); setStage("waiting");
    try {
      const created = await apiFetch<ApiPayment>("/payments", {
        method: "POST",
        body: JSON.stringify({ bookingId, method: "mpesa" }),
      });
      setPayment(created);
    } catch (err) {
      if (err instanceof Error && err.message === "SESSION_EXPIRED") { router.push(`/sign-in?redirect=/pay/${bookingId}`); return; }
      setError("Couldn't start the M-Pesa payment. Please try again."); setStage("ready");
    }
  }

  const travel = booking ? parseFloat(booking.travelFee ?? "0") : 0;
  const servicePrice = booking ? parseFloat(booking.service.price) : 0;
  const total = servicePrice + travel;

  return (
    <>
      <Header />
      <main className="flex min-h-[70vh] items-center justify-center bg-[var(--paper)] px-6 py-20">
        <div className="w-full max-w-sm text-center">
          {stage === "loading" && (<p className="text-sm text-[var(--charcoal-text)]/50">Loading…</p>)}
          {stage === "error" && (<h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">We couldn&apos;t find that booking</h1>)}
          {(stage === "ready" || stage === "waiting") && booking && (
            <>
              <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Confirm &amp; pay</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">{booking.service.name}</h1>
              <p className="mt-1 text-sm text-[var(--charcoal-text)]/60">
                {new Date(booking.scheduledAt).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}
              </p>
              {booking.address && (
                <p className="mt-1 text-xs text-[var(--charcoal-text)]/50">
                  {booking.address}{booking.zone ? ` · ${booking.zone.name} (${booking.zone.label})` : ""}
                </p>
              )}
              <div className="mt-6 space-y-1.5 rounded-sm border border-[var(--paper-line)] bg-white px-4 py-3 text-left text-sm">
                <div className="flex justify-between"><span className="text-[var(--charcoal-text)]/70">Service</span><span>{formatKes(servicePrice.toString())}</span></div>
                <div className="flex justify-between"><span className="text-[var(--charcoal-text)]/70">Travel</span><span>{formatKes(travel.toString())}</span></div>
                <div className="flex justify-between border-t border-[var(--paper-line)] pt-1.5 font-medium"><span>Total</span><span className="text-[var(--gold-dim)]">{formatKes(total.toString())}</span></div>
              </div>
              {error && <p className="mt-4 text-xs text-red-700">{error}</p>}
              {stage === "ready" ? (
                <button onClick={handlePay} className="mt-8 w-full rounded-sm bg-[var(--ink)] px-5 py-3.5 text-sm font-medium text-[var(--gold-bright)] transition hover:bg-[var(--panel)]">Pay with M-Pesa</button>
              ) : (
                <div className="mt-8 rounded-md border border-[var(--gold-dim)]/40 bg-[var(--panel)] px-6 py-8">
                  <p className="text-sm text-[var(--cream)]">Check your phone for the M-Pesa prompt and enter your PIN.</p>
                  <p className="mt-3 text-xs text-[var(--cream-dim)]">Waiting for confirmation…</p>
                </div>
              )}
            </>
          )}
          {stage === "confirmed" && (
            <>
              <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">Booking confirmed</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">You&apos;re all set.</h1>
              <p className="mt-3 text-sm text-[var(--charcoal-text)]/60">A confirmation and tax receipt will be sent to you shortly.</p>
              <a href="/" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--gold-dim)] hover:gap-2.5">Back to home <span aria-hidden>→</span></a>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}