import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import {
  Package, ArrowRight, Target, Compass, Scale, Store, Database,
  HandshakeIcon, LayoutDashboard, Sprout, ShieldCheck, Wallet, Gauge,
} from "lucide-react";
import { Reveal } from "@/components/landing/reveal";
import { SpotlightCard } from "@/components/landing/spotlight-card";

export const metadata = {
  title: "About Suppliq: why it exists",
  description:
    "Independent retailers and wholesalers sit on the data needed to run well and rarely have the hours to use it. Suppliq exists to close that gap.",
};

export default async function AboutPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <>
      <style>{`
        @keyframes aboutAurora {
          0%,100% { transform: translate(-50%,-30%) scale(1); }
          50%     { transform: translate(-44%,-24%) scale(1.14); }
        }
        @keyframes driftY {
          0%,100% { transform: translateY(0); }
          50%     { transform: translateY(-12px); }
        }
        .about-aurora { animation: aboutAurora 18s ease-in-out infinite; }
        .drift { animation: driftY 7s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .about-aurora, .drift { animation: none; }
        }
      `}</style>

      <div className="min-h-screen bg-white text-gray-900 antialiased">
        <Nav />
        <Hero />
        <MissionVision />
        <TheGap />
        <Principles />
        <Commitments />
        <Cta />
        <Foot />
      </div>
    </>
  );
}

function Nav() {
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
          <Link href="/#analysis" className="text-sm font-medium text-white/60 hover:text-white">Analysis</Link>
          <Link href="/#platform" className="text-sm font-medium text-white/60 hover:text-white">Platform</Link>
          <Link href="/about" className="text-sm font-medium text-white">About</Link>
          <Link href="/#pricing" className="text-sm font-medium text-white/60 hover:text-white">Pricing</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-white/60 hover:text-white">Sign in</Link>
          <Link href="/signup" className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-blue-400">
            Start free trial
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section
      className="relative overflow-hidden bg-slate-950 px-6 pb-20 pt-20"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)",
        backgroundSize: "36px 36px",
      }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="about-aurora absolute left-1/2 top-0 h-[520px] w-[820px] rounded-full bg-violet-600/12 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
        <Reveal direction="left">
          <p className="mb-4 text-sm font-bold uppercase tracking-widest text-violet-300">About Suppliq</p>
          <h1 className="mb-6 text-4xl font-bold leading-[1.1] tracking-tight text-white md:text-6xl">
            The information is already there. <br className="hidden md:block" />
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
              Nobody has the hours.
            </span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-white/50">
            A shop with three branches generates more operational data in a
            month than a finance team could read in a week. It sits in till
            receipts, delivery notes and supplier invoices, and almost none of
            it gets used, because the person who could act on it is busy
            running the shop.
          </p>
        </Reveal>

        <Reveal direction="right" delay={120}>
          <div className="drift relative mx-auto max-w-md">
            <div className="absolute inset-0 -z-10 rounded-full bg-blue-500/20 blur-3xl" />
            <Image
              src="/img/network.svg"
              alt="Several branches feeding one system"
              width={560}
              height={400}
              priority
              className="w-full"
              unoptimized
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function MissionVision() {
  return (
    <section className="border-b border-gray-100 px-6 py-24">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2">
        <Reveal direction="up" className="h-full">
          <SpotlightCard
            glow="139,92,246"
            className="flex h-full flex-col rounded-2xl border border-gray-200/70 bg-white p-9 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-500/5"
          >
            <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 transition-transform duration-300 group-hover:scale-110">
              <Target className="h-6 w-6 text-white" />
            </span>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-violet-600">Our mission</p>
            <p className="text-2xl font-bold leading-snug tracking-tight text-gray-900">
              To give independent retailers and wholesalers the operational
              intelligence that until now only large chains could afford.
            </p>
            <p className="mt-5 text-sm leading-relaxed text-gray-500">
              Enterprise systems have forecast demand, flagged shrinkage and
              projected cash for decades. That capability has stayed behind
              six-figure implementations and teams to run them. The maths does
              not care how big the business is, and neither should the price.
            </p>
          </SpotlightCard>
        </Reveal>

        <Reveal direction="up" delay={110} className="h-full">
          <SpotlightCard
            glow="20,184,166"
            className="flex h-full flex-col rounded-2xl border border-gray-200/70 bg-white p-9 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl hover:shadow-teal-500/5"
          >
            <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 transition-transform duration-300 group-hover:scale-110">
              <Compass className="h-6 w-6 text-white" />
            </span>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-teal-600">Our vision</p>
            <p className="text-2xl font-bold leading-snug tracking-tight text-gray-900">
              A market where the size of a business no longer decides the
              quality of its decisions.
            </p>
            <p className="mt-5 text-sm leading-relaxed text-gray-500">
              A family wholesaler and a national chain face the same questions
              every week. One answers them with a team of analysts and the
              other with a gut feeling at eleven at night. Closing that gap is
              worth more to the smaller business than to anyone else.
            </p>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}

function TheGap() {
  return (
    <section className="border-b border-gray-100 bg-slate-50 px-6 py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
        <Reveal direction="left">
          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-blue-100/60 to-violet-100/40 blur-2xl" />
            <Image
              src="/img/signal.svg"
              alt="Scattered daily readings resolving into a clear trend"
              width={560}
              height={320}
              className="w-full rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm"
              unoptimized
            />
          </div>
        </Reveal>

        <Reveal direction="right" delay={100}>
          <h2 className="mb-6 text-3xl font-bold tracking-tight text-gray-900 md:text-4xl">
            Every week, the same four questions go unanswered
          </h2>
          <div className="space-y-4">
            {[
              "What is about to run out, and how much should I order?",
              "Which stock is sitting still and holding my money?",
              "Is anything leaving without being paid for?",
              "Will there be enough in the account at the end of the month?",
            ].map((q, i) => (
              <Reveal key={q} direction="up" delay={160 + i * 90}>
                <div className="flex items-start gap-3 rounded-xl border border-gray-200/70 bg-white p-4 transition-colors hover:border-blue-200">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-xs font-bold text-blue-600">
                    {i + 1}
                  </span>
                  <p className="text-sm font-medium leading-relaxed text-gray-700">{q}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-sm leading-relaxed text-gray-500">
            None of these need new information. They need the existing records
            read properly, every week, by something that does not get tired or
            busy. That is the entire product.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

const PRINCIPLES = [
  {
    icon: Scale,
    title: "Calculated, not guessed",
    body:
      "Every figure comes from a defined calculation over the business's own records, with the reasoning shown next to it. If a number cannot be explained, it does not belong on screen.",
  },
  {
    icon: Store,
    title: "The shop comes first",
    body:
      "Analysis is valuable. Taking money is essential. The two run as separate services, so selling is never held up by anything running alongside it.",
  },
  {
    icon: Database,
    title: "Records before intelligence",
    body:
      "A forecast built on incomplete history is worse than no forecast, because it is believed. The operational system was finished before the first analysis was attempted.",
  },
  {
    icon: HandshakeIcon,
    title: "Earn the position",
    body:
      "Software that tells a business what to do is asking for real trust. That is repaid with a complete audit trail, isolated data, and nothing taken for training.",
  },
];

function Principles() {
  return (
    <section className="border-b border-gray-100 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-14 max-w-2xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-blue-600">What we hold to</p>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 md:text-4xl">
            Four commitments, chosen because they are expensive
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-gray-500">
            Anyone can state principles. These are the ones that cost
            something to keep, which is the only reason they are worth stating.
          </p>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.title} direction={i % 2 === 0 ? "left" : "right"} delay={(i % 2) * 90} className="h-full">
              <SpotlightCard className="flex h-full items-start gap-5 rounded-2xl border border-gray-200/70 bg-white p-7 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gray-800 to-gray-950 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  <p.icon className="h-5 w-5 text-white" />
                </span>
                <div>
                  <h3 className="mb-2 font-bold text-gray-900">{p.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-500">{p.body}</p>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const COMMITMENTS = [
  {
    icon: Sprout,
    tone: "from-emerald-500 to-emerald-700",
    label: "Growth",
    title: "Grow without losing your grip on it",
    body:
      "A second branch should double your turnover, not your guesswork. Suppliq keeps every location on one set of numbers, so expanding adds revenue instead of blind spots.",
  },
  {
    icon: ShieldCheck,
    tone: "from-blue-500 to-blue-700",
    label: "Protection",
    title: "Catch losses while they are still small",
    body:
      "Shrinkage, mispriced lines and expenses drifting out of range are found the week they happen. A problem caught in days costs a fraction of the same problem found at year end.",
  },
  {
    icon: Wallet,
    tone: "from-violet-500 to-violet-700",
    label: "Cash",
    title: "Put your capital back to work",
    body:
      "Money buried in stock that will not sell for a year is money you cannot spend on stock that sells this month. We find it, price it, and tell you how to move it.",
  },
  {
    icon: Gauge,
    tone: "from-amber-500 to-amber-700",
    label: "Confidence",
    title: "Decide on evidence, not instinct",
    body:
      "Every recommendation arrives with the figures behind it and the reasoning spelled out, so you can act on it quickly or disagree with it on the merits. Both beat guessing.",
  },
];

function Commitments() {
  return (
    <section className="bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 grid items-center gap-12 lg:grid-cols-[1.15fr_minmax(0,0.85fr)]">
          <Reveal direction="left">
            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-emerald-600">
              Our commitment
            </p>
            <h2 className="mb-5 text-3xl font-bold tracking-tight text-gray-900 md:text-4xl">
              Four promises to every business that runs on Suppliq
            </h2>
            <p className="text-lg leading-relaxed text-gray-500">
              A system like this earns its place by changing outcomes, not by
              adding screens. These are the outcomes we hold ourselves to, and
              the reason every feature either serves one of them or does not
              get built.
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
          {COMMITMENTS.map((c, i) => (
            <Reveal key={c.label} direction="up" delay={(i % 2) * 90} className="h-full">
              <SpotlightCard
                glow="16,185,129"
                className="flex h-full flex-col rounded-2xl border border-gray-200/70 bg-white p-8 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/5"
              >
                <span className={`mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${c.tone} transition-transform duration-300 group-hover:scale-110`}>
                  <c.icon className="h-6 w-6 text-white" />
                </span>
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-400">
                  {c.label}
                </p>
                <h3 className="mb-3 text-xl font-bold tracking-tight text-gray-900">
                  {c.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-500">{c.body}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section
      className="relative overflow-hidden bg-slate-950 px-6 py-24"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.02) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="about-aurora absolute left-1/2 top-1/2 h-[380px] w-[640px] rounded-full bg-blue-600/14 blur-3xl" />
      </div>
      <Reveal className="relative mx-auto max-w-3xl text-center">
        <h2 className="mb-5 text-4xl font-bold tracking-tight text-white md:text-5xl">
          Put it to work on your own numbers
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-lg text-white/50">
          Open the demo to see how it reads a live business, or start a trial
          and point it at yours. Fourteen days, every feature, no card.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/login?demo=true" className="flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-slate-900 transition-all hover:bg-gray-100">
            <LayoutDashboard className="h-4 w-4" />
            Open the live demo
          </Link>
          <Link href="/signup" className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 py-3.5 text-base font-semibold text-white/70 transition-all hover:border-white/25 hover:bg-white/10 hover:text-white">
            Start your free trial
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

function Foot() {
  return (
    <footer className="border-t border-gray-100 bg-white px-6 py-14">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 sm:flex-row">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500">
            <Package className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-gray-900">Suppliq</span>
        </Link>
        <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-400">
          <Link href="/#analysis" className="hover:text-gray-700">Analysis</Link>
          <Link href="/#platform" className="hover:text-gray-700">Platform</Link>
          <Link href="/#pricing" className="hover:text-gray-700">Pricing</Link>
          <Link href="/login?demo=true" className="hover:text-gray-700">Live demo</Link>
        </nav>
        <p className="text-sm text-gray-400">&copy; {new Date().getFullYear()} Suppliq</p>
      </div>
    </footer>
  );
}
