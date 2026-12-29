import { Fragment, type ReactNode } from "react";

/**
 * Renders the small subset of Markdown that Claude actually emits in its
 * explanations, which in practice is **bold** spans and nothing else.
 *
 * The prompts ask for plain prose (see ai/utils/llm.py), but that instruction
 * is not on every prompt and a model will reach for emphasis regardless. The
 * result was literal asterisks on screen, which reads as a rendering bug on
 * the page that is meant to showcase the AI layer.
 *
 * Deliberately not a Markdown library: this runs on text a language model
 * produced, so the parser stays a whitelist that can only ever emit <strong>.
 * Nothing here can inject markup, because no HTML is ever interpreted.
 */
export function InlineMarkdown({ text }: { text: string }) {
  return <>{parseInline(text)}</>;
}

function parseInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*\*([\s\S]+?)\*\*/g;
  let cursor = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) {
      out.push(<Fragment key={key++}>{text.slice(cursor, match.index)}</Fragment>);
    }
    out.push(
      <strong key={key++} className="font-semibold text-slate-700">
        {match[1]}
      </strong>
    );
    cursor = match.index + match[0].length;
  }

  if (cursor < text.length) {
    // Any marker left over is unmatched, which happens whenever the caller
    // truncates the source and cuts a bold span in half. Showing it would put
    // a stray ** on screen, so it is dropped rather than rendered.
    out.push(<Fragment key={key++}>{text.slice(cursor).replace(/\*\*/g, "")}</Fragment>);
  }

  return out;
}
