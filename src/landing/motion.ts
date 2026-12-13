import { useEffect, useRef, useState, type RefObject } from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Writes the first-viewport scroll progress (0..1) to a CSS variable `--p` on the element, without re-rendering. */
export function useScrollVar(ref: RefObject<HTMLElement>, reduced: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) {
      el?.style.setProperty("--p", "0");
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, reduced]);
}

/**
 * Index of the step block currently in the reading zone (-1 = still on the hero).
 * On phones the sticky scene covers the top half, so the reading zone sits lower.
 */
export function useActiveStep(count: number): [number, (i: number) => (el: HTMLElement | null) => void] {
  const [active, setActive] = useState(-1);
  const els = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    const visible = new Set<number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = Number((e.target as HTMLElement).dataset.step);
          if (e.isIntersecting) visible.add(i);
          else visible.delete(i);
        }
        if (visible.size) setActive(Math.max(...visible));
        else if (window.scrollY < window.innerHeight * 0.5) setActive(-1);
      },
      { rootMargin: mobile ? "-62% 0px -30% 0px" : "-45% 0px -45% 0px" },
    );
    els.current.slice(0, count).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);

  const register = (i: number) => (el: HTMLElement | null) => {
    els.current[i] = el;
  };
  return [active, register];
}

/** Count up to `target` once `run` turns true. */
export function useCountUp(target: number, run: boolean, reduced: boolean, ms = 900): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) {
      setValue(0);
      return;
    }
    if (reduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, run, reduced, ms]);
  return value;
}
