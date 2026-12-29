"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  TrendingUp, TrendingDown, ScanSearch, Banknote, Layers, Newspaper,
} from "lucide-react";

type Panel = {
  icon: typeof TrendingUp;
  tag: string;
  accent: string;
  dot: string;
  title: string;
  blurb: string;
  render: () => ReactNode;
};

const PANELS: Panel[] = [
  {
    icon: TrendingUp,
    tag: "Replenishment",
    accent: "from-violet-500 to-violet-600",
    dot: "bg-violet-500",
    title: "Order the right quantity, early enough to matter",
    blurb:
      "Reorder points and order quantities worked out per product and per branch from real demand, not a flat minimum someone set once.",
    render: () => (
      <Rows
        head={["Product", "Cover left", "Order"]}
        rows={[
          ["CAT6 patch cable 3m", "14 days", "240", "critical"],
          ["Soldering station 60W", "0.7 days", "60", "critical"],
          ["LED downlight 10W", "1.8 days", "114", "high"],
          ["DIN rail MCB 16A", "6 days", "50", "high"],
        ]}
      />
    ),
  },
  {
    icon: TrendingDown,
    tag: "Working capital",
    accent: "from-amber-500 to-amber-600",
    dot: "bg-amber-500",
    title: "Find the money sitting still",
    blurb:
      "Stock past any useful level of cover is identified and priced, so excess inventory becomes a number you can act on rather than a feeling.",
    render: () => (
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between rounded-lg bg-amber-50 px-4 py-3">
          <span className="text-xs font-medium text-amber-900">Capital held beyond useful cover</span>
          <span className="text-lg font-bold tabular-nums text-amber-900">€88,340</span>
        </div>
        <Rows
          head={["Product", "Cover", "Tied up"]}
          rows={[
            ["HDMI cable 2m", "212 days", "€3,100", "severe"],
            ["USB wall charger 20W", "148 days", "€2,440", "high"],
            ["Cable ties 200mm", "131 days", "€1,870", "high"],
          ]}
        />
      </div>
    ),
  },
  {
    icon: ScanSearch,
    tag: "Irregularities",
    accent: "from-red-500 to-red-600",
    dot: "bg-red-500",
    title: "See the week it happens, not at month end",
    blurb:
      "Stock leaving without a sale behind it, expenses outside their run rate, demand breaking sharply from pattern. Each scored and explained.",
    render: () => (
      <div className="space-y-2.5">
        {[
          ["critical", "11 units left stock with no sale recorded", "Champagne · Bordeaux branch · Tuesday"],
          ["critical", "Marketing spend 4.2× its usual monthly rate", "€9,800 against a €2,300 run rate"],
          ["warning", "Demand up 240% against the eight-week average", "CAT6 patch cable · both branches"],
        ].map(([sev, title, sub]) => (
          <div key={title} className="flex gap-3 rounded-lg border border-gray-200/80 bg-white p-3">
            <span
              className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
                sev === "critical" ? "bg-red-500" : "bg-amber-500"
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-900">{title}</p>
              <p className="mt-0.5 text-[11px] text-gray-400">{sub}</p>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: Banknote,
    tag: "Cash position",
    accent: "from-teal-500 to-teal-600",
    dot: "bg-teal-500",
    title: "Thirty days of visibility",
    blurb:
      "A daily projection from forecast demand, purchase commitments already made, and your actual expense run rate.",
    render: () => (
      <div>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-400">Net position, day 30</p>
            <p className="text-2xl font-bold tabular-nums text-gray-900">€41,620</p>
          </div>
          <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
            Positive throughout
          </span>
        </div>
        <div className="flex h-24 items-end gap-[3px]">
          {[52,55,53,58,61,59,64,62,67,70,66,71,74,72,69,73,77,75,79,82,78,83,86,84,88,85,90,93,89,95].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-[2px] bg-gradient-to-t from-teal-200 to-teal-500 transition-transform duration-200 hover:scale-y-105"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-gray-400">
          <span>Today</span><span>Day 15</span><span>Day 30</span>
        </div>
      </div>
    ),
  },
  {
    icon: Layers,
    tag: "Range performance",
    accent: "from-indigo-500 to-indigo-600",
    dot: "bg-indigo-500",
    title: "Know which lines earn their shelf",
    blurb:
      "Every product ranked on what it contributes and how steadily it sells. The combination says where tight replenishment pays for itself.",
    render: () => (
      <div>
        <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-wider text-gray-400">
          <span>← Steadier demand</span>
          <span>Higher revenue ↑</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            [14, "bg-indigo-600 text-white", "Tight control"], [11, "bg-indigo-500 text-white", ""], [1, "bg-indigo-400 text-white", "Watch closely"],
            [1, "bg-indigo-300 text-indigo-900", ""], [10, "bg-indigo-300 text-indigo-900", ""], [0, "bg-gray-100 text-gray-400", ""],
            [19, "bg-indigo-100 text-indigo-700", ""], [18, "bg-indigo-100 text-indigo-700", ""], [6, "bg-gray-100 text-gray-400", "Review"],
          ].map(([n, cls, label], i) => (
            <div key={i} className={`rounded-lg p-3 text-center transition-transform duration-200 hover:scale-105 ${cls as string}`}>
              <p className="text-lg font-bold tabular-nums">{n as number}</p>
              {label ? <p className="text-[9px] leading-tight opacity-80">{label as string}</p> : <p className="text-[9px] opacity-0">.</p>}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    icon: Newspaper,
    tag: "Weekly briefing",
    accent: "from-blue-500 to-blue-600",
    dot: "bg-blue-500",
    title: "One read, Monday morning",
    blurb:
      "A written summary of what moved, what is at risk, which supplier needs watching, and the single thing most worth doing this week.",
    render: () => (
      <div className="rounded-lg border border-gray-200/80 bg-white p-4">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          Monday briefing
        </p>
        <p className="text-xs leading-relaxed text-gray-600">
          The most urgent issue is the soldering station line at Bordeaux, which
          has under a day of cover against steady demand and a four-day lead
          time. Revenue held at <span className="font-semibold text-gray-900">€84,230</span> for
          the month, up 12.4%, carried mostly by cable.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-gray-600">
          Worth your attention: <span className="font-semibold text-gray-900">€88,340</span> is
          now tied up in stock past useful cover, concentrated in three lines
          that have not moved since September.
        </p>
      </div>
    ),
  },
];

export function AnalysisShowcase() {
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    // Cycles on its own so the section demonstrates itself, and stops for good
    // the moment the visitor takes control: nothing is worse than a panel that
    // moves while you are reading it.
    if (!seen || touched) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((i) => (i + 1) % PANELS.length), 5200);
    return () => clearInterval(t);
  }, [seen, touched]);

  const panel = PANELS[active];

  return (
    <div ref={ref} className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
        {PANELS.map((p, i) => {
          const on = i === active;
          return (
            <button
              key={p.tag}
              onClick={() => { setActive(i); setTouched(true); }}
              className={`group flex shrink-0 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-300 lg:w-full ${
                on
                  ? "border-gray-900/10 bg-white shadow-md"
                  : "border-transparent bg-white/50 hover:bg-white hover:shadow-sm"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br transition-transform duration-300 ${p.accent} ${
                  on ? "scale-100" : "scale-90 opacity-60 group-hover:opacity-100"
                }`}
              >
                <p.icon className="h-4 w-4 text-white" />
              </span>
              <span className={`whitespace-nowrap text-sm font-semibold transition-colors lg:whitespace-normal ${on ? "text-gray-900" : "text-gray-400 group-hover:text-gray-700"}`}>
                {p.tag}
              </span>
              {on && (
                <span className="ml-auto hidden h-1.5 w-1.5 rounded-full lg:block">
                  <span className={`block h-1.5 w-1.5 rounded-full ${p.dot}`} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-gray-200/70 bg-white p-7 shadow-sm">
        <div
          aria-hidden
          className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${panel.accent}`}
        />
        <div key={active} className="animate-[panelIn_0.45s_ease-out]">
          <h3 className="mb-2 text-xl font-bold tracking-tight text-gray-900">{panel.title}</h3>
          <p className="mb-6 max-w-xl text-sm leading-relaxed text-gray-500">{panel.blurb}</p>
          {panel.render()}
        </div>
      </div>
    </div>
  );
}

function Rows({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200/80">
      <div className="grid grid-cols-[1fr_auto_auto] gap-4 bg-gray-50 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
        {head.map((h) => <span key={h} className="last:text-right">{h}</span>)}
      </div>
      {rows.map(([name, mid, right, sev]) => (
        <div
          key={name}
          className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-t border-gray-100 px-4 py-2.5 transition-colors hover:bg-gray-50/80"
        >
          <span className="flex items-center gap-2 truncate text-xs font-medium text-gray-700">
            {sev && (
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  sev === "critical" || sev === "severe" ? "bg-red-500" : "bg-amber-500"
                }`}
              />
            )}
            {name}
          </span>
          <span className="whitespace-nowrap text-xs tabular-nums text-gray-500">{mid}</span>
          <span className="whitespace-nowrap text-right text-xs font-semibold tabular-nums text-gray-900">{right}</span>
        </div>
      ))}
    </div>
  );
}
