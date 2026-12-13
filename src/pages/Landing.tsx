import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Download, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import Logo from "@/components/Logo";
import AppFooter from "@/components/AppFooter";
import TenderScene from "@/landing/TenderScene";
import { useActiveStep, usePrefersReducedMotion, useScrollVar } from "@/landing/motion";

const STEPS = [
  {
    k: "Find",
    title: "Scan the portal, not your inbox.",
    body: "Rifto pulls every open tender from ISRO e-procurement and scores each one against your sectors, keywords and locations. The ones you can win rise to the top.",
  },
  {
    k: "Read",
    title: "All 27 pages. Read.",
    body: "The full tender PDF, not the listing. Deadline, EMD, quantities, required documents, eligibility, and the clauses that get bids rejected, pulled out in a minute or two.",
  },
  {
    k: "Match",
    title: "Every line, against your catalog.",
    body: "Each requirement is matched to a SKU you actually stock. A partial match names the parameter to confirm. A gap is called a gap.",
  },
  {
    k: "Price",
    title: "A number you can defend.",
    body: "Cost builds up from matched SKUs and the tender's quantities. You set margin and risk buffer; the bid updates as you type. No invented L1: that needs award history, and it's next.",
  },
  {
    k: "Check",
    title: "Know if you'd be disqualified.",
    body: "Required documents and eligibility checked against what your company holds. Missing items flagged. Risk rated low, medium or high, with the reason.",
  },
  {
    k: "Draft",
    title: "A proposal in your name.",
    body: "Executive summary, point-by-point technical response and compliance annexure, written only from the tender and your data. Edit it, download the PDF, submit.",
  },
];

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "/sample-sku-catalog.csv", label: "Sample catalog", download: true },
];

function LandingNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between">
        <Logo to="/" tone="light" />
        <nav aria-label="Main" className="hidden md:flex items-center gap-7 text-sm text-paper/75">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} download={n.download || undefined} className="hover:text-paper">
              {n.label}
            </a>
          ))}
          <Link to="/login" className="hover:text-paper">Sign in</Link>
          <Button asChild size="sm" className="bg-paper text-ink hover:bg-white">
            <Link to="/dashboard">Open the bid desk</Link>
          </Button>
        </nav>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden text-paper hover:bg-ink-700 hover:text-paper" aria-label="Open menu">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[85vw] max-w-xs">
            <SheetHeader>
              <SheetTitle className="text-left">
                <Logo to="/" />
              </SheetTitle>
            </SheetHeader>
            <nav aria-label="Mobile" className="mt-8 flex flex-col gap-1 text-base" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
              {NAV.map((n) => (
                <a key={n.href} href={n.href} download={n.download || undefined} className="rounded-md px-3 py-3 hover:bg-muted">
                  {n.label}
                </a>
              ))}
              <Link to="/login" className="rounded-md px-3 py-3 hover:bg-muted">Sign in</Link>
              <Button asChild className="mt-4">
                <Link to="/dashboard">Open the bid desk</Link>
              </Button>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

const Landing = () => {
  const reduced = usePrefersReducedMotion();
  const sceneRef = useRef<HTMLDivElement>(null);
  useScrollVar(sceneRef, reduced);
  const [active, register] = useActiveStep(STEPS.length);

  return (
    <div className="bg-ink text-paper min-h-screen">
      <LandingNav />

      <section className="relative lg:grid lg:grid-cols-12" aria-label="How Rifto works">
        {/* Hero copy */}
        <div className="lg:col-span-6 lg:row-start-1 px-4 sm:px-6 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-8 pt-28 pb-10 lg:min-h-[100svh] flex flex-col justify-center">
          <p className="font-mono text-xs sm:text-sm tracking-[.2em] uppercase text-cobalt-light landing-rise" style={{ animationDelay: "0ms" }}>
            Government tenders · India
          </p>
          <h1
            className="mt-5 font-display font-black text-[clamp(2.9rem,8.4vw,7.75rem)] leading-[0.9] tracking-[-0.035em] text-paper"
            style={{ fontVariationSettings: '"opsz" 144' }}
          >
            <span className="block landing-rise" style={{ animationDelay: "80ms" }}>Read every tender.</span>
            <span className="block landing-rise text-cobalt-light" style={{ animationDelay: "200ms" }}>Bid on the right ones.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base sm:text-lg leading-relaxed text-paper/70 landing-rise" style={{ animationDelay: "320ms" }}>
            Rifto scans government procurement portals, reads the full tender PDF, matches it to your SKU catalog, prices the bid and checks your compliance
            documents, before the deadline.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3 landing-rise" style={{ animationDelay: "440ms" }}>
            <Button asChild size="lg" className="bg-cobalt hover:bg-cobalt-light text-white h-12 px-6 text-base">
              <Link to="/dashboard">
                Open the bid desk <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base bg-transparent border-ink-600 text-paper hover:bg-ink-700 hover:text-paper">
              <a href="#how">
                Watch it read a real tender <ArrowDown className="w-4 h-4 ml-2" />
              </a>
            </Button>
          </div>
        </div>

        {/* The subject. Sticky for the whole run, so each scroll step builds on the last. */}
        <div className="sticky top-0 z-10 h-[50svh] lg:h-[100svh] lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:self-start">
          <div ref={sceneRef} className="h-full w-full">
            <TenderScene step={active} reduced={reduced} />
          </div>
        </div>

        {/* Steps */}
        <ol id="how" className="relative z-0 lg:col-span-6 lg:row-start-2 px-4 sm:px-6 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-8 scroll-mt-[52svh] lg:scroll-mt-0">
          {STEPS.map((s, i) => (
            <li
              key={s.k}
              ref={register(i)}
              data-step={i}
              className="min-h-[62svh] lg:min-h-[85svh] flex flex-col justify-end lg:justify-center pb-10 lg:pb-0"
            >
              <div className={`max-w-lg motion-safe:transition-opacity motion-safe:duration-500 ${active === i ? "opacity-100" : "opacity-35"}`}>
                <p className="font-mono text-sm tracking-[.2em] uppercase text-cobalt-light">
                  {String(i + 1).padStart(2, "0")} · {s.k}
                </p>
                <h2
                  className="mt-3 font-display font-extrabold text-[clamp(2rem,4.6vw,3.6rem)] leading-[0.98] tracking-[-0.025em] text-paper"
                  style={{ fontVariationSettings: '"opsz" 120' }}
                >
                  {s.title}
                </h2>
                <p className="mt-4 text-base sm:text-lg leading-relaxed text-paper/70">{s.body}</p>
              </div>
            </li>
          ))}
          <li className="pb-16 lg:pb-24">
            <p className="max-w-lg text-xs text-paper/45 leading-relaxed">
              Shown with a real ISRO tender (SAC/CPUR/SA202600165401, Space Applications Centre) and Rifto's sample catalog. Matches, price and compliance here
              are worked by hand from that catalog to show the flow. Your results come from your own catalog and documents.
            </p>
          </li>
        </ol>
      </section>

      {/* Close */}
      <section className="relative border-t border-ink-600 bg-ink-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 lg:py-28 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-display font-black text-[clamp(2.4rem,6vw,5rem)] leading-[0.92] tracking-[-0.03em]" style={{ fontVariationSettings: '"opsz" 144' }}>
              Start with your catalog.
            </h2>
            <p className="mt-6 max-w-xl text-lg text-paper/70 leading-relaxed">
              Upload a CSV of what you sell (sku, name, specs, unit cost), tick the documents you hold, and Rifto reads tenders against them.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="bg-cobalt hover:bg-cobalt-light text-white h-12 px-6 text-base">
                <Link to="/company-profile">
                  Set up your profile <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base bg-transparent border-ink-600 text-paper hover:bg-ink-700 hover:text-paper">
                <a href="/sample-sku-catalog.csv" download>
                  <Download className="w-4 h-4 mr-2" /> Sample catalog
                </a>
              </Button>
            </div>
          </div>
          <dl className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 text-sm self-end">
            <div>
              <dt className="font-mono text-xs tracking-[.18em] uppercase text-cobalt-light">Live today</dt>
              <dd className="mt-3 space-y-1.5 text-paper/75">
                <p>ISRO e-procurement scanning</p>
                <p>AI relevance scoring</p>
                <p>Full-PDF tender analysis</p>
                <p>Spec-match &amp; pricing</p>
                <p>Compliance &amp; proposal draft</p>
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs tracking-[.18em] uppercase text-paper/45">Coming next</dt>
              <dd className="mt-3 space-y-1.5 text-paper/50">
                <p>L1 prediction from award history</p>
                <p>OCR for scanned tenders</p>
                <p>More portals (GeM, CPPP)</p>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="bg-ink">
        <AppFooter tone="dark" />
      </div>
    </div>
  );
};

export default Landing;
