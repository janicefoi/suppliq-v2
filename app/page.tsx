import Link from "next/link";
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
  Sparkles,
  TrendingUp,
  Users,
  Zap,
  ArrowRight,
  ScanSearch,
  Banknote,
  Newspaper,
  Layers,
  TrendingDown,
  ShieldAlert,
  Lock,
  FileCheck,
  Activity,
} from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";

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
        .anim-1 { animation: fadeSlideUp 0.7s ease-out 0.05s both; }
        .anim-2 { animation: fadeSlideUp 0.7s ease-out 0.2s  both; }
        .anim-3 { animation: fadeSlideUp 0.7s ease-out 0.35s both; }
        .anim-4 { animation: fadeSlideUp 0.7s ease-out 0.5s  both; }
        .anim-5 { animation: fadeSlideUp 0.7s ease-out 0.65s both; }
        .anim-6 { animation: fadeSlideUp 0.7s ease-out 0.85s both; }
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
        <div className="absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-blue-600/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-4xl text-center">
        <div className="anim-1 mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm font-medium text-white/60">
          <span className="inline-block h-2 w-2 rounded-full bg-violet-400" />
          Built and running · early access
        </div>

        <h1 className="anim-2 mb-6 text-5xl font-bold leading-[1.08] tracking-tight text-white md:text-7xl">
          Run every branch{" "}
          <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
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

      {/* Dashboard preview */}
      <div className="anim-6 relative mx-auto mt-16 max-w-5xl">
        <div className="absolute -bottom-8 left-1/2 h-28 w-3/4 -translate-x-1/2 rounded-full bg-blue-500/15 blur-3xl" />

        <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-black/60">
          <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="h-3 w-3 rounded-full bg-red-400/60" />
            <div className="h-3 w-3 rounded-full bg-yellow-400/60" />
            <div className="h-3 w-3 rounded-full bg-green-400/60" />
            <span className="ml-3 text-xs text-white/25">app.suppliq.com/dashboard</span>
          </div>

          <div className="bg-slate-900/95 p-6">
            <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { label: "Revenue (30d)", value: "€84,230", change: "+12.4%", color: "text-emerald-400" },
                { label: "Active Items", value: "1,284", change: "+3 today", color: "text-blue-400" },
                { label: "Low Stock", value: "23", change: "needs action", color: "text-red-400" },
                { label: "Pending POs", value: "12", change: "€23,400 value", color: "text-amber-400" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
                  <p className="mb-1 text-xs text-white/35">{s.label}</p>
                  <p className="text-xl font-bold text-white">{s.value}</p>
                  <p className={`mt-0.5 text-xs ${s.color}`}>{s.change}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-semibold text-white/70">Revenue, last 30 days</p>
                <span className="rounded-md bg-violet-500/15 px-2 py-1 text-[11px] font-medium text-violet-300">
                  Analysis active
                </span>
              </div>
              <div className="flex h-28 items-end gap-1">
                {[40,65,45,80,55,90,70,85,60,95,75,88,65,100,78,92,68,84,72,96,80,88,74,90,82,95,86,98,88,100].map(
                  (h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-sm"
                      style={{
                        height: `${h}%`,
                        background: `rgba(59,130,246,${0.25 + (h / 100) * 0.55})`,
                      }}
                    />
                  )
                )}
              </div>
              <div className="mt-5 space-y-2 border-t border-white/5 pt-4">
                {[
                  ["CAT6 cable: 14 days of cover left, order 240", "text-amber-400"],
                  ["CAT6 demand up 240% against its eight-week average", "text-violet-400"],
                  ["42 units of HDMI-2M holding €3,100 beyond useful cover", "text-blue-400"],
                ].map(([text, color]) => (
                  <p key={text} className={`flex items-center gap-2 text-xs ${color}`}>
                    <Sparkles className="h-3 w-3 shrink-0" />
                    {text}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Analysis ───────────────────────────────────────────────────────────────

const ANALYSES = [
  {
    icon: TrendingUp,
    iconBg: "bg-violet-600 text-white",
    tag: "Replenishment",
    title: "Order the right quantity, early enough to matter",
    description:
      "Reorder points and order quantities worked out per product and per branch from real demand, not a flat minimum someone set once. Each alert carries the days of cover you have left, the quantity to order, and the reasoning behind it.",
  },
  {
    icon: TrendingDown,
    iconBg: "bg-amber-600 text-white",
    tag: "Working capital",
    title: "Find the money sitting still",
    description:
      "Stock that has run past any useful level of cover is identified and priced, so excess inventory becomes a number you can act on rather than a feeling. Comes with markdown and branch-transfer options for clearing it.",
  },
  {
    icon: ScanSearch,
    iconBg: "bg-red-600 text-white",
    tag: "Irregularities",
    title: "See the week it happens, not at month end",
    description:
      "Stock leaving without a sale behind it, expenses well outside their run rate, demand that breaks sharply from pattern. Each one is scored for severity and explained, while the trail is still warm enough to follow.",
  },
  {
    icon: Banknote,
    iconBg: "bg-teal-600 text-white",
    tag: "Cash position",
    title: "Thirty days of visibility",
    description:
      "A daily projection built from forecast demand, purchase commitments already made, and your actual expense run rate. Enough warning to move a payment, chase a debtor, or hold an order.",
  },
  {
    icon: Layers,
    iconBg: "bg-indigo-600 text-white",
    tag: "Range performance",
    title: "Know which lines earn their shelf",
    description:
      "Every product ranked on what it contributes to revenue and how steadily it sells. The combination tells you where tight replenishment pays for itself and where it is effort spent on nothing.",
  },
  {
    icon: Newspaper,
    iconBg: "bg-blue-600 text-white",
    tag: "Weekly briefing",
    title: "One read, Monday morning",
    description:
      "A written summary of what moved, what is at risk, which supplier needs watching, and the single thing most worth doing this week. Written for an owner, not a report you have to interpret.",
  },
];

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

        <div className="grid gap-5 md:grid-cols-2">
          {ANALYSES.map((c, i) => (
            <FadeIn key={c.tag} delay={(i % 2) * 70}>
              <div className="h-full rounded-2xl border border-gray-200/70 bg-white p-7 transition-all hover:border-gray-300 hover:shadow-lg">
                <div className="mb-5 flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.iconBg}`}>
                    <c.icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
                    {c.tag}
                  </span>
                </div>
                <h3 className="mb-3 text-xl font-bold tracking-tight text-gray-900">
                  {c.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-500">{c.description}</p>
              </div>
            </FadeIn>
          ))}
        </div>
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
        <FadeIn className="mb-16 max-w-3xl">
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
        </FadeIn>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_FEATURES.map((f, i) => (
            <FadeIn key={f.title} delay={(i % 4) * 55}>
              <div className="h-full rounded-xl border border-gray-200/70 bg-white p-6 transition-all hover:shadow-md">
                <f.icon className="mb-4 h-5 w-5 text-blue-600" />
                <h3 className="mb-2 font-bold text-gray-900">{f.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{f.description}</p>
              </div>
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
      "Analysis runs as a separate service to the system that takes your money. If it is ever unavailable, the tills, stock and orders carry on exactly as normal.",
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
        <FadeIn className="mb-16 max-w-3xl">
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
        </FadeIn>

        <div className="grid gap-5 md:grid-cols-2">
          {TRUST_POINTS.map((t, i) => (
            <FadeIn key={t.title} delay={(i % 2) * 70}>
              <div className="flex h-full items-start gap-4 rounded-2xl border border-gray-200/70 bg-white p-7">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-900">
                  <t.icon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="mb-2 font-bold text-gray-900">{t.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-500">{t.body}</p>
                </div>
              </div>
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
      "1 branch · up to 3 users · 100 items",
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
            14 days free on every plan. No card to start, and nothing to cancel
            if you walk away.
          </p>
        </FadeIn>

        <div className="grid gap-6 lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <FadeIn key={p.name} delay={i * 80}>
              <div
                className={`relative flex h-full flex-col rounded-2xl border p-8 ${
                  p.highlighted
                    ? "border-blue-500 bg-slate-950 shadow-2xl shadow-blue-500/10"
                    : "border-gray-200 bg-white"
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
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[400px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-3xl" />

      <FadeIn className="relative mx-auto max-w-3xl text-center">
        <h2 className="mb-5 text-4xl font-bold tracking-tight text-white md:text-5xl">
          Judge it on real data
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-lg text-white/50">
          The demo is a two-branch business with eight months of trading behind
          it, so every alert, projection and ranking on screen was computed from
          an actual history. Nothing to install, no account, no card.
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
          <p className="text-sm text-gray-400">Early access</p>
        </div>
      </div>
    </footer>
  );
}
