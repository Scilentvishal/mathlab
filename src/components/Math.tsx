import { memo, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface TexProps {
  readonly latex: string;
  readonly display?: boolean;
}

/** Renders KaTeX. Invalid LaTeX falls back to the raw source instead of crashing (throwOnError: false). */
export const Tex = memo(function Tex({ latex, display = false }: TexProps) {
  const html = useMemo(
    () => katex.renderToString(latex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml', strict: 'ignore' }),
    [latex, display],
  );
  // KaTeX output is generated from a trusted renderer with trust:false (default); not user HTML.
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Splits text on $…$ and renders inline math. Use `\$` is not needed: lessons use ₹ for currency. */
export const RichText = memo(function RichText({ text }: { readonly text: string }) {
  const parts = text.split(/(\$[^$]+\$)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('$') && p.endsWith('$') && p.length > 2 ? <Tex key={i} latex={p.slice(1, -1)} /> : <span key={i}>{p}</span>,
      )}
    </>
  );
});
