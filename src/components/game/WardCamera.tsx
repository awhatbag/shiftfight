import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/** Presentation-only camera: every ward object retains its original world coordinates. */
export function WardCamera({ children, nurseY, viewportRef, panelRef, frozen }: {
  children: ReactNode;
  nurseY: number;
  viewportRef: RefObject<HTMLDivElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  frozen: boolean;
}) {
  const cameraRef = useRef<HTMLDivElement | null>(null);
  const target = useRef(0);
  const offset = useRef(0);
  const position = useRef(nurseY);
  const manual = useRef<number | null>(null);
  const limits = useRef({ min: 0, max: 0 });
  const drag = useRef<{ start: number; offset: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  position.current = nurseY;

  useEffect(() => {
    const viewport = viewportRef.current;
    const camera = cameraRef.current;
    const panel = panelRef.current;
    const world = camera?.querySelector<HTMLElement>(".ward-world");
    if (!viewport || !camera || !world) return;
    const measure = () => {
      const bounds = viewport.getBoundingClientRect();
      const panelTop = panel?.getBoundingClientRect().top ?? bounds.bottom;
      const available = Math.max(100, Math.min(bounds.height, panelTop - bounds.top) - 16);
      const worldHeight = world.offsetHeight;
      const overflow = Math.max(0, (worldHeight - bounds.height) / 2);
      limits.current = { min: -overflow, max: overflow + bounds.height - available };
      if (manual.current !== null) manual.current = Math.max(limits.current.min, Math.min(limits.current.max, manual.current));
      const feet = (bounds.height - worldHeight) / 2 + position.current * worldHeight;
      // Keep the nurse's body near the centre of the unobscured ward, panning south only.
      target.current = Math.max(0, feet - (available * 0.55 + 34));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(world);
    if (panel) observer.observe(panel);
    return () => observer.disconnect();
  }, [viewportRef, panelRef, nurseY]);

  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera || frozen) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = performance.now();
    const animate = (now: number) => {
      const delta = Math.min(50, now - previous);
      previous = now;
      const destination = manual.current ?? target.current;
      offset.current = reducedMotion.matches ? destination : offset.current + (destination - offset.current) * (1 - Math.exp(-delta / 180));
      if (Math.abs(destination - offset.current) < 0.1) offset.current = destination;
      camera.style.transform = `translate3d(0, ${-offset.current}px, 0)`;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [frozen]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const scroll = (event: WheelEvent) => {
      if (frozen || event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
      manual.current = Math.max(limits.current.min, Math.min(limits.current.max, (manual.current ?? offset.current) + event.deltaY * unit));
    };
    viewport.addEventListener("wheel", scroll, { passive: false });
    return () => viewport.removeEventListener("wheel", scroll);
  }, [viewportRef, frozen]);

  return <div ref={cameraRef} className="ward-camera absolute inset-0" style={{ touchAction: "none" }}
    onPointerDownCapture={() => { suppressClick.current = false; }}
    onTouchStart={(event) => {
      const touch = event.touches[0];
      if (!frozen && touch) {
        suppressClick.current = false;
        drag.current = { start: touch.clientY, offset: manual.current ?? offset.current, moved: false };
      }
    }}
    onTouchMove={(event) => {
      const touch = event.touches[0];
      const current = drag.current;
      if (frozen || !touch || !current) return;
      const distance = current.start - touch.clientY;
      if (Math.abs(distance) > 8) current.moved = true;
      if (current.moved) manual.current = Math.max(limits.current.min, Math.min(limits.current.max, current.offset + distance));
    }}
    onTouchEnd={() => { suppressClick.current = drag.current?.moved ?? false; drag.current = null; }}
    onTouchCancel={() => { drag.current = null; suppressClick.current = false; }}
    onClickCapture={(event) => {
      if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; }
      else manual.current = null;
    }}
  >{children}</div>;
}