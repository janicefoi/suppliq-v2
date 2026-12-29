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
  Route,
  TrendingDown,
  ShieldAlert,
  Database,
  Calculator,
  MessageSquareText,
  Lock,
} from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";

export const metadata = {
  title: "Suppliq: an ERP that explains itself",
  description:
    "Multi-branch inventory, point of sale and purchasing, with an AI layer that forecasts demand, flags anomalies and writes you a briefing every Monday. Free for 14 days, no card.",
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
        <HowItWorks />
        <AiLayer />
        <Foundation />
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
          <a href="#how" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            How it works
          </a>
          <a href="#ai" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            AI layer
          </a>
          <a href="#platform" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            Platform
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
          Your ERP knows everything.{" "}
          <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
            Now make it tell you something.
          </span>
        </h1>

        <p className="anim-3 mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-white/50">
          Suppliq records every sale, purchase order and stock movement across
          your branches, then reads that history back to you: what to reorder
          and when, which stock is quietly eating your cash, what broke last
          week, and where you will be in 30 days.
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
          No card required · The demo needs no signup at all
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
                  AI insights active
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
                  ["Reorder CAT6 cable: 14 days of cover left", "text-amber-400"],
                  ["Sales spike: CAT6 +240%", "text-violet-400"],
                  ["Overstock: 42 units of HDMI-2M tying up €3,100", "text-blue-400"],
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

// ── How it works ───────────────────────────────────────────────────────────

const STEPS = [
  {
    icon: Database,
    tone: "bg-blue-600",
    step: "01",
    title: "It captures the work you already do",
    body:
      "Every till sale, purchase order, delivery, transfer and write-off lands in one place as you work. No separate data entry, no spreadsheet to reconcile at the end of the month. The history builds itself.",
  },
  {
    icon: Calculator,
    tone: "bg-emerald-600",
    step: "02",
    title: "The maths runs on that history",
    body:
      "Economic order quantity, reorder points, Pareto classification, demand variability, exponential smoothing. Real formulas over your real numbers, recomputed as the data changes, not estimates from a language model.",
  },
  {
    icon: MessageSquareText,
    tone: "bg-violet-600",
    step: "03",
    title: "Claude explains what came out",
    body:
      "The AI reads the computed result and writes what it means for you in plain language, with its reasoning attached. Every figure on screen traces to a calculation you could check by hand.",
  },
];

function HowItWorks() {
  return (
    <section id="how" className="border-y border-gray-100 bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <FadeIn className="mb-16 max-w-3xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-blue-600">
            How it works
          </p>
          <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            Claude explains the numbers. It never computes them.
          </h2>
          <p className="text-lg leading-relaxed text-gray-500">
            That distinction is the whole design. A model asked to do arithmetic
            will produce a confident, plausible, wrong figure, and you would have
            no way to tell. So the figures come from code, and the AI is given
            the much easier job it is actually good at: saying what they mean.
          </p>
        </FadeIn>

        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <FadeIn key={s.step} delay={i * 90}>
              <div className="h-full rounded-2xl border border-gray-200/70 bg-white p-7 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.tone}`}>
                    <s.icon className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-2xl font-bold text-gray-200">{s.step}</span>
                </div>
                <h3 className="mb-3 text-lg font-bold text-gray-900">{s.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{s.body}</p>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={320}>
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-gray-200/70 bg-white p-5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <p className="text-sm leading-relaxed text-gray-500">
              <span className="font-semibold text-gray-700">Your data stays yours.</span>{" "}
              Each business is isolated at the database level, every action is
              written to an immutable audit log, and nothing you store is used to
              train any model.
            </p>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

// ── AI layer ───────────────────────────────────────────────────────────────

const AI_CAPABILITIES = [
  {
    icon: TrendingUp,
    iconBg: "bg-violet-600 text-white",
    tag: "Demand forecasting",
    title: "Know what to order before you run out",
    description:
      "Reorder alerts ranked by priority with suggested quantities, estimated days until stockout, and the reasoning behind each one. Growth shows your top 5 risks; Enterprise covers every SKU.",
  },
  {
    icon: ScanSearch,
    iconBg: "bg-red-600 text-white",
    tag: "Anomaly detection",
    title: "Catch problems before they escalate",
    description:
      "Unusual sales spikes, sudden stock drops, expense outliers and shrinkage surface the moment they appear, with severity scoring and a plain-language explanation. You find out straight away, not at month-end.",
  },
  {
    icon: TrendingDown,
    iconBg: "bg-amber-600 text-white",
    tag: "Overstock analysis",
    title: "Free up capital tied in slow stock",
    description:
      "Identifies excess inventory with days-of-cover calculations, capital-tied values, and markdown or inter-branch transfer suggestions to move stock where it will actually sell.",
  },
  {
    icon: Route,
    iconBg: "bg-emerald-600 text-white",
    tag: "Transfer recommendations",
    title: "Balance stock across all your locations",
    description:
      "Pinpoints which items should move between branches to prevent a stockout at one site while clearing overstock at another. Capital freed and reorder savings calculated for every suggestion.",
  },
  {
    icon: Layers,
    iconBg: "bg-indigo-600 text-white",
    tag: "Product classification",
    title: "Know which inventory actually drives revenue",
    description:
      "Pareto-ranks every SKU by revenue contribution (A/B/C) and demand volatility (X/Y/Z). See your high-value, high-risk items at a glance and apply the right replenishment strategy to each class.",
  },
  {
    icon: Banknote,
    iconBg: "bg-teal-600 text-white",
    tag: "Cash flow projection",
    title: "See 30 days out, before it happens",
    description:
      "Combines demand forecasts, upcoming reorder commitments and expense run rates into a daily projection, with commentary on what is driving it. Know your net cash position a month ahead.",
  },
  {
    icon: Newspaper,
    iconBg: "bg-blue-600 text-white",
    tag: "Weekly briefing",
    title: "Monday morning digest, written for you",
    description:
      "Every Monday, a plain-prose briefing: your top stockout risks, the biggest anomaly from last week, the supplier to watch, and one operational recommendation. Delivered in-app.",
  },
  {
    icon: Sparkles,
    iconBg: "bg-fuchsia-600 text-white",
    tag: "Market intelligence",
    title: "Supply chain news scored for your business",
    description:
      "Curated supply chain news graded for relevance to your industry and region, with live commodity prices and FX rates for your supplier currencies alongside disruption, pricing and logistics tags.",
  },
];

function AiLayer() {
  return (
    <section id="ai" className="px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <FadeIn className="mb-16 max-w-3xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-violet-600">
            The AI layer
          </p>
          <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            Eight analyses running on your own history
          </h2>
          <p className="text-lg leading-relaxed text-gray-500">
            Not a chatbot bolted onto a database. Each of these is a specific
            question a business owner actually asks, answered from your data and
            recomputed as it changes.
          </p>
        </FadeIn>

        <div className="grid gap-5 md:grid-cols-2">
          {AI_CAPABILITIES.map((c, i) => (
            <FadeIn key={c.tag} delay={(i % 2) * 70}>
              <div className="group h-full rounded-2xl border border-gray-200/70 bg-white p-7 transition-all hover:border-gray-300 hover:shadow-lg">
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

const FOUNDATION_FEATURES = [
  {
    icon: LayoutDashboard,
    title: "Multi-branch dashboard",
    description: "Real-time view across every location. Filter by branch, product or date range and catch issues before they become expensive.",
  },
  {
    icon: ShoppingCart,
    title: "Inventory & point of sale",
    description: "Live stock levels, low-stock alerts, and a till that handles retail, wholesale and credit sales in one flow.",
  },
  {
    icon: Zap,
    title: "Purchase orders",
    description: "Raise POs, track deliveries, match supplier invoices against received stock, and keep a clean audit trail throughout.",
  },
  {
    icon: Users,
    title: "Customer & supplier records",
    description: "Credit balances, payment history and overdue invoice reminders in one place. No chasing records across three systems.",
  },
  {
    icon: BarChart3,
    title: "Reports",
    description: "Sales reporting on every plan. Growth and above adds Profit & Loss and Stock Movements, with full filtering and CSV export.",
  },
  {
    icon: Globe2,
    title: "Multi-currency & multi-locale",
    description: "EUR, GBP, USD and 15+ currencies, with regional supply chain keywords, commodity prices and FX rates tuned to your country.",
  },
  {
    icon: Building2,
    title: "Role-based access",
    description: "Admins, managers and cashiers each see exactly what they need. Permissions go down to branch level.",
  },
  {
    icon: ShieldAlert,
    title: "Audit log",
    description: "Immutable record of every create, update, void and login across your whole organisation. Know who did what, and when.",
  },
];

function Foundation() {
  return (
    <section id="platform" className="border-t border-gray-100 bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <FadeIn className="mb-16 max-w-3xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-blue-600">
            The platform
          </p>
          <h2 className="mb-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            A complete ERP underneath it
          </h2>
          <p className="text-lg leading-relaxed text-gray-500">
            The AI is only as good as the records beneath it, so the records
            came first: inventory, purchasing, point of sale, people and
            permissions, all built before a single forecast was attempted.
          </p>
        </FadeIn>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FOUNDATION_FEATURES.map((f, i) => (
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
      "Inventory & stock management",
      "Point of sale (retail, wholesale, credit)",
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
      "P&L and Stock Movement reports",
      "Multi-branch stock transfers",
      "Reorder alerts (top 5 items)",
      "Priority support",
    ],
    cta: "Start free trial",
    ctaHref: "/signup",
  },
  {
    name: "Enterprise",
    price: "€199",
    period: "/month",
    description: "Unlimited scale, full AI suite.",
    badge: null,
    highlighted: false,
    features: [
      "Unlimited branches, users and items",
      "Everything in Growth",
      "Full reorder analysis (all items, with reasoning)",
      "Overstock analysis & transfer recommendations",
      "Product classification (ABC / XYZ)",
      "Anomaly detection",
      "30-day cash flow projection",
      "Weekly briefing",
      "Market intelligence & news feed",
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
            14 days free on every plan. No card needed to start, and nothing to
            cancel if you walk away.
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
          Look at it before you decide
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-lg text-white/50">
          The demo is a real business with eight months of trading history behind
          it, so every forecast, alert and classification on screen is computed
          from actual data. No signup, no card, nothing to uninstall.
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
              Multi-branch inventory, purchasing and point of sale, with an AI
              layer that reads your own trading history back to you.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-2">
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-400">Product</p>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><a href="#how" className="hover:text-gray-700">How it works</a></li>
                <li><a href="#ai" className="hover:text-gray-700">AI layer</a></li>
                <li><a href="#platform" className="hover:text-gray-700">Platform</a></li>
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
          <p className="text-sm text-gray-400">
            Early access. Built in the open.
          </p>
        </div>
      </div>
    </footer>
  );
}
