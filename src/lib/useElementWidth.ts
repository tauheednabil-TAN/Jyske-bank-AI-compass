import { useLayoutEffect, useRef, useState } from "react";

/**
 * Measure an element's width.
 *
 * Recharts' own ResponsiveContainer is the obvious choice here and was the first
 * thing tried. It measured 0 and never recovered in a container that is laid out
 * but not yet painted — which is exactly what happens when a chart is mounted
 * inside a hidden panel, an iframe that has not been composited, or a route that
 * renders before it is shown. A chart that silently renders nothing is a bad
 * failure mode for a page whose whole job is to show a portfolio.
 *
 * So: measure on layout, subscribe to ResizeObserver, and fall back to a window
 * resize listener. The chart gets an explicit pixel width and cannot be 0 by
 * accident.
 */
export function useElementWidth<T extends HTMLElement>(): [
  React.RefObject<T | null>,
  number,
] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const next = el.getBoundingClientRect().width;
      setWidth((prev) => (Math.abs(prev - next) > 0.5 ? next : prev));
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);

    // One deferred re-measure catches the case where fonts or a parent
    // transition settle after the first layout pass.
    const raf = requestAnimationFrame(measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(raf);
    };
  }, []);

  return [ref, width];
}
