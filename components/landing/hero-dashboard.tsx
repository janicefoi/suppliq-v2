"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, TrendingUp, AlertTriangle, Wallet } from "lucide-react";
import { DISPLAY_LOCALE } from "@/lib/format";

const BARS = [40,65,45,80,55,90,70,85,60,95,75,88,65,100,78,92,68,84,72,96,80,88,74,90,82,95,86,98,88,100];

const METRICS = [
  { label: "Revenue (30d)", prefix: "€", target: 84230, suffix: "", change: "+12.4%", tone: "text-emerald-400" },
  { label: "Active items",  prefix: "",  target: 1284,  suffix: "", change: "+3 today", tone: "text-blue-400" },
  { label: "Low stock",     prefix: "",  target: 23,    suffix: "", change: "needs action", tone: "text-red-400" },
  { label: "Open orders",   prefix: "",  target: 12,    suffix: "", change: "€23,400 value", tone: "text-amber-400" },
];

const INSIGHTS = [
  { icon: AlertTriangle, tone: "text-amber-300",  bg: "bg-amber-400/10",  text: "CAT6 cable is down to 14 days of cover. Order 240." },
  { icon: TrendingUp,    tone: "text-violet-300", bg: "bg-violet-400/10", text: "CAT6 demand is running 240% above its eight-week average." },
  { icon: Wallet,        tone: "text-blue-300",   bg: "bg-blue-400/10",   text: "42 units of HDMI-2M are holding €3,100 past useful cover." },
];

/**
 * The product shot in the hero. It animates once on entry and then cycles the
 * insight line, because a still screenshot of a dashboard says "software" and
 * a moving one says "software that is doing something".
 *
 * Everything respects prefers-reduced-motion: counters jump to their final
 * value and the cycling stops, so the same information is on screen either
 * way and nothing depends on the animation to be readable.
 */
export function HeroDashboard() {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setLive(true); io.disconnect(); } },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!live || reduced) return;
    const t = setInterval(() => setActive((i) => (i + 1) % INSIGHTS.length), 3200);
    return () => clearInterval(t);
  }, [live, reduced]);

  return (
    <div ref={ref} className="relative mx-auto mt-16 max-w-5xl">
      <div className="absolute -bottom-10 left-1/2 h-32 w-3/4 -translate-x-1/2 rounded-full bg-blue-500/20 blur-3xl" />

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 shadow-2xl shadow-black/60 backdrop-blur">
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/[0.04] px-4 py-3">
          <div className="h-3 w-3 rounded-full bg-red-400/60" />
          <div className="h-3 w-3 rounded-full bg-yellow-400/60" />
          <div className="h-3 w-3 rounded-full bg-green-400/60" />
          <span className="ml-3 text-xs text-white/25">app.suppliq.com/dashboard</span>
          <span className="ml-auto flex items-center gap-1.5 text-[10px] font-medium text-emerald-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Live
          </span>
        </div>

        <div className="p-6">
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {METRICS.map((m, i) => (
              <div
                key={m.label}
                className="rounded-xl border border-white/5 bg-white/[0.03] p-4 transition-colors duration-300 hover:border-white/15 hover:bg-white/[0.06]"
                style={{ transitionDelay: `${i * 40}ms` }}
              >
                <p className="mb-1 text-xs text-white/35">{m.label}</p>
                <p className="text-xl font-bold tabular-nums text-white">
                  {m.prefix}
                  <CountUp to={m.target} run={live} instant={reduced} />
                </p>
                <p className={`mt-0.5 text-xs ${m.tone}`}>{m.change}</p>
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

            <div className="group flex h-28 items-end gap-1">
              {BARS.map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm transition-[height,background] duration-500 ease-out hover:!bg-blue-300"
                  style={{
                    height: live || reduced ? `${h}%` : "0%",
                    transitionDelay: reduced ? "0ms" : `${i * 22}ms`,
                    background: `rgba(59,130,246,${0.25 + (h / 100) * 0.55})`,
                  }}
                  title={`${h}%`}
                />
              ))}
            </div>

            <div className="relative mt-5 h-10 border-t border-white/5 pt-4">
              {INSIGHTS.map((ins, i) => (
                <p
                  key={ins.text}
                  className={`absolute inset-x-0 top-4 flex items-center gap-2 text-xs transition-all duration-500 ${ins.tone} ${
                    i === active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1.5 opacity-0"
                  }`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-md ${ins.bg}`}>
                    <ins.icon className="h-3 w-3" />
                  </span>
                  {ins.text}
                </p>
              ))}
            </div>

            <div className="mt-2 flex gap-1.5">
              {INSIGHTS.map((ins, i) => (
                <button
                  key={ins.text}
                  onClick={() => setActive(i)}
                  aria-label={`Show insight ${i + 1}`}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i === active ? "w-6 bg-white/50" : "w-2 bg-white/15 hover:bg-white/30"
                  }`}
                />
              ))}
              <Sparkles className="ml-auto h-3 w-3 text-white/20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CountUp({ to, run, instant }: { to: number; run: boolean; instant: boolean }) {
  const [n, setN] = useState(instant ? to : 0);

  useEffect(() => {
    if (instant) { setN(to); return; }
    if (!run) return;
    let frame = 0;
    const total = 48;
    const id = setInterval(() => {
      frame += 1;
      // Ease-out so the number decelerates into place instead of ticking
      // linearly, which reads as a counter rather than a measurement.
      const p = 1 - Math.pow(1 - frame / total, 3);
      setN(Math.round(to * p));
      if (frame >= total) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [run, to, instant]);

  return <>{n.toLocaleString(DISPLAY_LOCALE)}</>;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
