"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Method = "email" | "phone";
type Step = "input" | "code";

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const [method, setMethod] = useState<Method>("email");
  const [step, setStep] = useState<Step>("input");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRequestEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/email/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Failed to send code");
      }
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send the code. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/email/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Invalid code");
      }
      const data = await res.json();
      if (data.accessToken) {
        localStorage.setItem("dakesliv_token", data.accessToken);
      }
      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't verify the code. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <main className="flex min-h-[70vh] items-center justify-center bg-[var(--paper)] px-6 py-20">
        <div className="w-full max-w-sm">
          <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.25em] text-[var(--gold-dim)] uppercase">
            Sign in
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--charcoal-text)]">
            One account, every service.
          </h1>

          {/* Method tabs */}
          <div className="mt-6 flex gap-2 rounded-sm bg-[var(--paper)] p-1">
            <button
              type="button"
              onClick={() => { setMethod("email"); setStep("input"); setError(null); setCode(""); }}
              className={`flex-1 rounded-sm px-3 py-2 text-xs font-medium transition ${
                method === "email"
                  ? "bg-[var(--ink)] text-[var(--gold-bright)]"
                  : "text-[var(--charcoal-text)]/60"
              }`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => { setMethod("phone"); setStep("input"); setError(null); setCode(""); }}
              className={`flex-1 rounded-sm px-3 py-2 text-xs font-medium transition ${
                method === "phone"
                  ? "bg-[var(--ink)] text-[var(--gold-bright)]"
                  : "text-[var(--charcoal-text)]/60"
              }`}
            >
              Phone
            </button>
          </div>

          {/* Email flow — WORKING */}
          {method === "email" && step === "input" && (
            <form onSubmit={handleRequestEmailOtp} className="mt-6 space-y-4">
              <p className="text-sm leading-relaxed text-[var(--charcoal-text)]/60">
                Enter your email and we&apos;ll send you a 6-digit code. No password to remember.
              </p>
              <div>
                <label htmlFor="email" className="text-xs font-medium text-[var(--charcoal-text)]/70">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-sm text-[var(--charcoal-text)] outline-none focus:border-[var(--gold-dim)]"
                />
              </div>
              {error && <p className="text-xs text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={loading || !email}
                className="w-full rounded-sm bg-[var(--ink)] px-5 py-3.5 text-sm font-medium text-[var(--gold-bright)] transition hover:bg-[var(--panel)] disabled:opacity-50"
              >
                {loading ? "Sending code…" : "Send code"}
              </button>
            </form>
          )}

          {method === "email" && step === "code" && (
            <form onSubmit={handleVerifyEmailOtp} className="mt-6 space-y-4">
              <div className="rounded-sm border border-green-500/30 bg-green-50 px-4 py-3 text-xs text-green-800">
                ✅ Code sent to <strong>{email}</strong>. Check your inbox.
              </div>
              <div>
                <label htmlFor="code" className="text-xs font-medium text-[var(--charcoal-text)]/70">
                  6-digit code
                </label>
                <input
                  id="code"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="mt-1.5 w-full rounded-sm border border-[var(--paper-line)] bg-white px-3 py-3 text-center text-lg font-mono tracking-widest text-[var(--charcoal-text)] outline-none focus:border-[var(--gold-dim)]"
                />
              </div>
              {error && <p className="text-xs text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full rounded-sm bg-[var(--ink)] px-5 py-3.5 text-sm font-medium text-[var(--gold-bright)] transition hover:bg-[var(--panel)] disabled:opacity-50"
              >
                {loading ? "Verifying…" : "Verify & sign in"}
              </button>
              <button
                type="button"
                onClick={() => { setStep("input"); setCode(""); setError(null); }}
                className="w-full text-xs text-[var(--charcoal-text)]/60 hover:text-[var(--charcoal-text)]"
              >
                ← Use a different email
              </button>
            </form>
          )}

          {/* Phone flow — coming soon */}
          {method === "phone" && (
            <div className="mt-6 rounded-sm border border-[var(--paper-line)] bg-white px-5 py-6 text-center">
              <p className="text-3xl">📱</p>
              <p className="mt-3 font-[family-name:var(--font-display)] text-lg text-[var(--charcoal-text)]">
                SMS sign-in coming soon
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--charcoal-text)]/60">
                We&apos;re setting up SMS delivery to Kenyan and international numbers.
                <br />
                <strong>Use Email sign-in today</strong> — it works immediately.
              </p>
              <button
                type="button"
                onClick={() => setMethod("email")}
                className="mt-5 rounded-sm bg-[var(--ink)] px-5 py-2.5 text-xs font-medium text-[var(--gold-bright)]"
              >
                Sign in with email instead
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}