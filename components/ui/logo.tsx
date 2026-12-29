/**
 * The Suppliq wordmark.
 *
 * No icon tile. The name already ends in "iq", so the weight and colour shift
 * on those two letters lets the reader notice it without the name being
 * respelled as SupplIQ, which would be a different word on invoices, in search
 * results and in anyone's address bar.
 *
 * One definition on purpose: the landing page, About, register, login, signup
 * and the sidebar all render this, so the mark cannot drift between them.
 */
interface LogoProps {
  className?: string;
  /** Tailwind text size class controlling the whole wordmark. */
  textSize?: string;
  /** "dark" is for the navy sidebar and the dark landing header. */
  variant?: "light" | "dark";
}

export function Logo({ className, textSize = "text-2xl", variant = "light" }: LogoProps) {
  const stem = variant === "dark" ? "text-white" : "text-gray-900";
  // The accent lifts on dark so it stays legible without glowing.
  const accent = variant === "dark" ? "text-blue-400" : "text-blue-600";

  return (
    <span
      className={`inline-flex items-baseline tracking-[-0.035em] ${textSize} ${className ?? ""}`}
    >
      <span className={`font-medium ${stem}`}>Suppl</span>
      <span className={`font-bold ${accent}`}>iq</span>
    </span>
  );
}
