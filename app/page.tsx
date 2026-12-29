import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Globe2,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Zap,
  ArrowRight,
  ShieldAlert,
  Lock,
  FileCheck,
  Activity,
} from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { HeroDashboard } from "@/components/landing/hero-dashboard";
import { AnalysisShowcase } from "@/components/landing/analysis-showcase";
import { SpotlightCard } from "@/components/landing/spotlight-card";
import { Reveal } from "@/components/landing/reveal";

export const metadata = {
  title: "Suppliq: operations software for multi-branch retail and wholesale",
  description:
    "Point of sale, inventory and purchasing across every branch, with continuous analysis of what to reorder, what is tying up capital, and where your cash lands in 30 days. Free for 14 days.",
};

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <>
      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes auroraA {
          0%,100% { transform: translate(-50%, -33%) scale(1); }
          50%     { transform: translate(-42%, -28%) scale(1.15); }
        }
        @keyframes auroraB {
          0%,100% { transform: translate(-50%, -50%) scale(1.05); opacity: .55; }
          50%     { transform: translate(-58%, -44%) scale(0.9);  opacity: .85; }
        }
        @keyframes panelIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .anim-1 { animation: fadeSlideUp 0.7s ease-out 0.05s both; }
        .anim-2 { animation: fadeSlideUp 0.7s ease-out 0.2s  both; }
        .anim-3 { animation: fadeSlideUp 0.7s ease-out 0.35s both; }
        .anim-4 { animation: fadeSlideUp 0.7s ease-out 0.5s  both; }
        .anim-5 { animation: fadeSlideUp 0.7s ease-out 0.65s both; }
        .anim-6 { animation: fadeSlideUp 0.7s ease-out 0.85s both; }
        .aurora-a { animation: auroraA 16s ease-in-out infinite; }
        .aurora-b { animation: auroraB 20s ease-in-out infinite; }
        .headline-sheen {
          /* background-image, not the background shorthand: the shorthand
             resets background-clip, which wipes the bg-clip-text utility and
             paints the headline as a solid block instead of gradient text.
             NB: no apostrophes in here. Inline style content is escaped on the
             server and not on the client, so one character is enough to break
             hydration for the whole page. */
          background-image: linear-gradient(100deg, #a78bfa 10%, #60a5fa 30%, #c4b5fd 50%, #60a5fa 70%, #a78bfa 90%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: shimmer 7s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .aurora-a, .aurora-b, .headline-sheen { animation: none; }
        }
      `}</style>
      <div className="min-h-screen bg-white text-gray-900 antialiased">
        <Navbar />
        <Hero />
        <Intelligence />
        <Platform />
        <Trust />
        <Pricing />
        <CtaBanner />
        <Footer />
      </div>
    </>
  );
}

// ── Navbar ─────────────────────────────────────────────────────────────────

function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500">
            <Package className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Suppliq</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <a href="#analysis" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            Analysis
          </a>
          <a href="#platform" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            Platform
          </a>
          <a href="#trust" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            Why trust it
          </a>
          <Link href="/about" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            About
          </Link>
          <a href="#pricing" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            Pricing
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm font-medium text-white/60 transition-colors hover:text-white"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-blue-400"
          >
            Start free trial
          </Link>
        </div>
      </div>
    </header>
  );
}

// ── Hero ───────────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section
      className="relative overflow-hidden bg-slate-950 px-6 pb-24 pt-20"
      style={{
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)",
        backgroundSize: "36px 36px",
      }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="aurora-a absolute left-1/2 top-0 h-[600px] w-[900px] rounded-full bg-blue-600/12 blur-3xl" />
        <div className="aurora-b absolute left-1/3 top-1/3 h-[420px] w-[620px] rounded-full bg-violet-600/12 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-4xl text-center">
        <div className="anim-1 mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm font-medium text-white/60">
          <span className="inline-block h-2 w-2 rounded-full bg-violet-400" />
          Built for multi-branch retail and wholesale
        </div>

        <h1 className="anim-2 mb-6 text-5xl font-bold leading-[1.08] tracking-tight text-white md:text-7xl">
          Run every branch{" "}
          <span className="headline-sheen bg-clip-text text-transparent">
            without losing the thread.
          </span>
        </h1>

        <p className="anim-3 mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-white/50">
          Suppliq brings point of sale, inventory and purchasing into one
          system, then works continuously on what it records: what to reorder
          and how much, which stock is holding your capital, what broke from
          pattern this week, and where your cash lands thirty days out.
        </p>

        <div className="anim-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="flex items-center gap-2 rounded-xl bg-blue-500 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-500/20 transition-all hover:bg-blue-400 hover:shadow-xl hover:shadow-blue-500/30"
          >
            Start 14-day free trial
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login?demo=true"
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 py-3.5 text-base font-semibold text-white/70 backdrop-blur-sm transition-all hover:border-white/25 hover:bg-white/10 hover:text-white"
          >
            <LayoutDashboard className="h-4 w-4" />
            Open the live demo
          </Link>
        </div>

        <p className="anim-5 mt-4 text-sm text-white/25">
          No card required · The demo opens without an account
        </p>
      </div>

      <HeroDashboard />
    </section>
  );
}

// ── Analysis ───────────────────────────────────────────────────────────────

function Intelligence() {
  return (
    <section id="analysis" className="border-y border-gray-100 bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <FadeIn className="mb-16 max-w-3xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-violet-600">
            Analysis
          </p>
          <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            The answers are already in your sales. Getting them out is the work.
          </h2>
          <p className="text-lg leading-relaxed text-gray-500">
            Every business this size is sitting on the data needed to run it
            well. What is missing is the hours to pull it apart each week.
            Suppliq does that continuously, on your own trading history, and
            tells you what it found.
          </p>
        </FadeIn>

        <AnalysisShowcase />
      </div>
    </section>
  );
}

// ── Platform ───────────────────────────────────────────────────────────────

const PLATFORM_FEATURES = [
  {
    icon: ShoppingCart,
    title: "Point of sale",
    description: "Retail, wholesale and credit sales in one flow, with printable receipts and live stock written down as you sell.",
  },
  {
    icon: Package,
    title: "Inventory",
    description: "Stock levels by branch, reorder thresholds, transfers between locations, and a reason recorded against every movement.",
  },
  {
    icon: Zap,
    title: "Purchasing",
    description: "Raise orders, receive deliveries in full or in part, and match supplier invoices against what actually arrived.",
  },
  {
    icon: Users,
    title: "Customers & suppliers",
    description: "Credit limits, outstanding balances, payment history and overdue reminders, kept against the record they belong to.",
  },
  {
    icon: LayoutDashboard,
    title: "Multi-branch",
    description: "Every figure available per branch or combined, so you can compare locations without exporting anything.",
  },
  {
    icon: BarChart3,
    title: "Reporting",
    description: "Sales, profit and loss, and stock movement, filterable by branch, product or period, and exportable to CSV.",
  },
  {
    icon: Building2,
    title: "Roles & permissions",
    description: "Owners, managers and till staff each see what their job needs, scoped down to the branch they work in.",
  },
  {
    icon: Globe2,
    title: "Currencies & regions",
    description: "EUR, GBP, USD and more, with tax handling and regional context that matches where you actually trade.",
  },
];

function Platform() {
  return (
    <section id="platform" className="px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 grid items-center gap-12 lg:grid-cols-[1.15fr_minmax(0,0.85fr)]">
          <Reveal direction="left">
            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-blue-600">
              Platform
            </p>
            <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
              A full operations system underneath
            </h2>
            <p className="text-lg leading-relaxed text-gray-500">
              Analysis is only as good as the records beneath it, so the records
              came first. This is a complete working system, not a reporting layer
              bolted onto one you already pay for.
            </p>
          </Reveal>
          <Reveal direction="right" delay={120}>
            <div className="relative">
              <div className="absolute -inset-6 -z-10 rounded-full bg-gradient-to-br from-blue-100/70 to-violet-100/50 blur-2xl" />
              <Image
                src="/img/network.svg"
                alt="Several branches feeding one system"
                width={560}
                height={400}
                className="w-full"
                unoptimized
              />
            </div>
          </Reveal>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_FEATURES.map((f, i) => (
            <FadeIn key={f.title} delay={(i % 4) * 55} className="h-full">
              <SpotlightCard className="h-full rounded-xl border border-gray-200/70 bg-white p-6 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5">
                <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 transition-all duration-300 group-hover:scale-110 group-hover:bg-blue-600">
                  <f.icon className="h-5 w-5 text-blue-600 transition-colors duration-300 group-hover:text-white" />
                </span>
                <h3 className="mb-2 font-bold text-gray-900">{f.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{f.description}</p>
              </SpotlightCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Trust ──────────────────────────────────────────────────────────────────

const TRUST_POINTS = [
  {
    icon: FileCheck,
    title: "Every figure is calculated, never estimated",
    body:
      "Each number comes from a defined calculation over your own records, and the reasoning is shown alongside it. Nothing on screen is a guess you cannot check.",
  },
  {
    icon: Activity,
    title: "The shop keeps trading regardless",
    body:
      "Analysis runs as a separate service from the one that takes your money, so your tills, stock and orders never depend on it. Selling is never blocked by anything else.",
  },
  {
    icon: ShieldAlert,
    title: "A complete audit trail",
    body:
      "Every sale, void, price change, stock adjustment and login is written to a permanent record showing who did it and when. Nothing is quietly editable.",
  },
  {
    icon: Lock,
    title: "Your data stays yours",
    body:
      "Each business is isolated from every other at the database level, and nothing you store is used to train anything or shared with anyone.",
  },
];

function Trust() {
  return (
    <section id="trust" className="border-y border-gray-100 bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 grid items-center gap-12 lg:grid-cols-[1.2fr_minmax(0,0.8fr)]">
        <Reveal direction="left">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-emerald-600">
            Why trust it
          </p>
          <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            Advice is worthless if you cannot check it
          </h2>
          <p className="text-lg leading-relaxed text-gray-500">
            Software that tells a business what to do has to earn that
            position. These are the commitments the system is built on, and
            they are structural rather than promises.
          </p>
        </Reveal>
          <Reveal direction="scale" delay={120}>
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-emerald-100/60 to-blue-100/40 blur-2xl" />
              <Image
                src="/img/ledger.svg"
                alt="A permanent record of every movement"
                width={480}
                height={360}
                className="w-full"
                unoptimized
              />
            </div>
          </Reveal>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {TRUST_POINTS.map((t, i) => (
            <FadeIn key={t.title} delay={(i % 2) * 70} className="h-full">
              <SpotlightCard
                glow="16,185,129"
                className="flex h-full items-start gap-4 rounded-2xl border border-gray-200/70 bg-white p-7 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gray-800 to-gray-950 shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <t.icon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="mb-2 font-bold text-gray-900">{t.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-500">{t.body}</p>
                </div>
              </SpotlightCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Pricing ────────────────────────────────────────────────────────────────

const PLANS = [
  {
    name: "Starter",
    price: "€29",
    period: "/month",
    description: "One location, getting started.",
    badge: null,
    highlighted: false,
    features: [
      "1 branch · up to 3 users · 1,000 items",
      "Point of sale, retail, wholesale and credit",
      "Inventory & stock management",
      "Customer & supplier records",
      "Purchase orders & expense tracking",
      "Sales reports & CSV export",
      "Email support",
    ],
    cta: "Start free trial",
    ctaHref: "/signup",
  },
  {
    name: "Growth",
    price: "€79",
    period: "/month",
    description: "Multiple sites, growing fast.",
    badge: "Most popular",
    highlighted: true,
    features: [
      "Up to 3 branches · 10 users · 1,000 items",
      "Everything in Starter",
      "Profit and loss & stock movement reports",
      "Stock transfers between branches",
      "Replenishment alerts, top 5 items",
      "Priority support",
    ],
    cta: "Start free trial",
    ctaHref: "/signup",
  },
  {
    name: "Enterprise",
    price: "€199",
    period: "/month",
    description: "Unlimited scale, every analysis.",
    badge: null,
    highlighted: false,
    features: [
      "Unlimited branches, users and items",
      "Everything in Growth",
      "Replenishment across the whole range",
      "Working capital & transfer recommendations",
      "Range performance analysis",
      "Irregularity detection",
      "30-day cash position",
      "Weekly briefing",
      "Market & supply chain intelligence",
    ],
    cta: "Start free trial",
    ctaHref: "/signup",
  },
];

function Pricing() {
  return (
    <section id="pricing" className="px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <FadeIn className="mb-14 text-center">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-blue-600">
            Pricing
          </p>
          <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            Pick a plan, change it whenever
          </h2>
          <p className="mx-auto max-w-xl text-lg text-gray-500">
            14 days free on every plan, with every feature unlocked. No card
            to start, and you can move between plans as you grow.
          </p>
        </FadeIn>

        <div className="grid gap-6 lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <FadeIn key={p.name} delay={i * 80}>
              <div
                className={`relative flex h-full flex-col rounded-2xl border p-8 transition-all duration-300 hover:-translate-y-1.5 ${
                  p.highlighted
                    ? "border-blue-500 bg-slate-950 shadow-2xl shadow-blue-500/20 hover:shadow-blue-500/40 lg:-translate-y-2 lg:hover:-translate-y-3.5"
                    : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-xl"
                }`}
              >
                {p.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-500 px-3 py-1 text-xs font-bold text-white">
                    {p.badge}
                  </span>
                )}

                <h3 className={`mb-1 text-lg font-bold ${p.highlighted ? "text-white" : "text-gray-900"}`}>
                  {p.name}
                </h3>
                <p className={`mb-6 text-sm ${p.highlighted ? "text-white/40" : "text-gray-400"}`}>
                  {p.description}
                </p>

                <div className="mb-7 flex items-baseline gap-1">
                  <span className={`text-4xl font-bold tracking-tight ${p.highlighted ? "text-white" : "text-gray-900"}`}>
                    {p.price}
                  </span>
                  <span className={`text-sm ${p.highlighted ? "text-white/40" : "text-gray-400"}`}>
                    {p.period}
                  </span>
                </div>

                <ul className="mb-8 flex-1 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${p.highlighted ? "text-blue-400" : "text-blue-600"}`}
                      />
                      <span className={`text-sm leading-snug ${p.highlighted ? "text-white/70" : "text-gray-600"}`}>
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={p.ctaHref}
                  className={`flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold transition-all ${
                    p.highlighted
                      ? "bg-blue-500 text-white hover:bg-blue-400"
                      : "border border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {p.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={200}>
          <p className="mt-10 text-center text-sm text-gray-400">
            All prices in EUR · Billed monthly · Annual billing saves ~17%
          </p>
        </FadeIn>
      </div>
    </section>
  );
}

// ── CTA ────────────────────────────────────────────────────────────────────

function CtaBanner() {
  return (
    <section
      className="relative overflow-hidden bg-slate-950 px-6 py-24"
      style={{
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.02) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="aurora-b absolute left-1/2 top-1/2 h-[400px] w-[700px] rounded-full bg-blue-600/14 blur-3xl" />
        <div className="aurora-a absolute left-1/2 top-1/2 h-[320px] w-[520px] rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      <FadeIn className="relative mx-auto max-w-3xl text-center">
        <h2 className="mb-5 text-4xl font-bold tracking-tight text-white md:text-5xl">
          See it running on a real business
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-lg text-white/50">
          Open a working two-branch operation and look at what it knows: what
          to reorder, what is holding capital, what broke from pattern last
          week. Every figure computed from its own trading history.
        </p>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login?demo=true"
            className="flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-slate-900 transition-all hover:bg-gray-100"
          >
            <LayoutDashboard className="h-4 w-4" />
            Open the live demo
          </Link>
          <Link
            href="/signup"
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 py-3.5 text-base font-semibold text-white/70 transition-all hover:border-white/25 hover:bg-white/10 hover:text-white"
          >
            Start your free trial
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </FadeIn>
    </section>
  );
}

// ── Footer ─────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white px-6 py-14">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-start justify-between gap-10 md:flex-row">
          <div className="max-w-xs">
            <Link href="/" className="mb-4 flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500">
                <Package className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-gray-900">Suppliq</span>
            </Link>
            <p className="text-sm text-gray-400">
              Point of sale, inventory and purchasing for multi-branch retail
              and wholesale, with the analysis that should come with them.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10">
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-400">Product</p>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><a href="#analysis" className="hover:text-gray-700">Analysis</a></li>
                <li><a href="#platform" className="hover:text-gray-700">Platform</a></li>
                <li><a href="#trust" className="hover:text-gray-700">Why trust it</a></li>
                <li><Link href="/about" className="hover:text-gray-700">About</Link></li>
                <li><a href="#pricing" className="hover:text-gray-700">Pricing</a></li>
              </ul>
            </div>
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-400">Get started</p>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><Link href="/login?demo=true" className="hover:text-gray-700">Live demo</Link></li>
                <li><Link href="/signup" className="hover:text-gray-700">Free trial</Link></li>
                <li><Link href="/login" className="hover:text-gray-700">Sign in</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-8 sm:flex-row">
          <p className="text-sm text-gray-400">
            &copy; {new Date().getFullYear()} Suppliq
          </p>
          <p className="text-sm text-gray-400">Built for retail and wholesale</p>
        </div>
      </div>
    </footer>
  );
}
