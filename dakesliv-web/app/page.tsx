import Header from "@/components/Header";
import Hero from "@/components/Hero";
import UnitsGrid from "@/components/UnitsGrid";
import HowItWorks from "@/components/HowItWorks";
import Footer from "@/components/Footer";

// FoundationBanner is intentionally not rendered here until the Foundation
// program is actually running â€” the component, its /foundation page, and
// the backend's foundation_allocations logic all stay fully working, just
// not publicly surfaced yet. To bring it back: import FoundationBanner from
// "@/components/FoundationBanner" and add <FoundationBanner /> after
// <HowItWorks />.

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="bg-[var(--ink)] px-6 py-10 text-center">
          <p className="font-[family-name:var(--font-label)] text-[12px] tracking-[0.3em] text-[var(--gold-dim)] uppercase">
            Featured
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--cream)]">
            The Signature Groom — KES 5,500
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cream-dim)]">
            Haircut, straight-razor shave, hot towel, scalp massage. Delivered to your home, office or villa.
          </p>
        </section>
        <Hero />
        <UnitsGrid />
        <HowItWorks />
      </main>
      <Footer />
    </>
  );
}

