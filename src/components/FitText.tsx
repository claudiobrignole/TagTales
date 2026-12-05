import React, { useLayoutEffect, useRef, useState } from "react";

/**
 * Testo su una sola riga che occupa esattamente tutta la larghezza del suo contenitore.
 * La grandezza del carattere si ricalcola quando cambia la larghezza o quando il font finisce di caricarsi,
 * così funziona in ogni lingua, qualunque sia la lunghezza della parola.
 */
export default function FitText({
  as: Tag = "span",
  className = "",
  children,
}: {
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
  children: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<number | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;
    const BASE = 100;
    const fit = () => {
      const textWidth = measure.getBoundingClientRect().width;
      const boxWidth = box.clientWidth;
      if (textWidth > 0 && boxWidth > 0) setSize(Math.floor((boxWidth / textWidth) * BASE * 100) / 100);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => observer.disconnect();
  }, [children]);

  const Element = Tag as any;
  return (
    <div ref={boxRef} className="relative w-full">
      {/* Copia invisibile a 100px, serve solo a misurare la larghezza del testo. */}
      <span ref={measureRef} aria-hidden="true" className={`${className} absolute left-0 top-0 whitespace-nowrap invisible pointer-events-none`} style={{ fontSize: 100 }}>
        {children}
      </span>
      <Element className={`${className} block whitespace-nowrap`} style={size ? { fontSize: size } : undefined}>
        {children}
      </Element>
    </div>
  );
}
