import { useEffect, useState, type ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { preloadArtwork } from "@/lib/assetPreloader";

/** Ward-flavoured status lines rotated through the loading ticker. */
const LOADING_LINES = [
  "Triaging…",
  "Administering IV pixels…",
  "Searching for a working pen…",
  "Decoding doctor's handwriting…",
  "Hunting for a bladder scanner…",
  "Stealing pillows from Ward 4…",
  "Waiting for pharmacy approval…",
  "Untangling IV tubing…",
  "Dodging the bed manager…",
  "Defibrillating ward assets…",
  "Titrating caffeine drip…",
  "Aspirating sprite cache…",
] as const;

/** Mount gameplay only after artwork is fetched and decoded; loading never runs its clocks. */
export function ArtworkLoadingGate({ artwork, children }: { artwork: readonly string[]; children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({ loaded: 0, total: artwork.length, ready: false, failed: false });
  useEffect(() => {
    let cancelled = false;
    setState({ loaded: 0, total: artwork.length, ready: false, failed: false });
    void preloadArtwork(artwork, (loaded, total) => {
      if (!cancelled) setState({ loaded, total, ready: false, failed: false });
    }).then((failed) => {
      if (!cancelled) setState((previous) => ({ ...previous, ready: failed.length === 0, failed: failed.length > 0 }));
    });
    return () => { cancelled = true; };
  }, [artwork, attempt]);

  useEffect(() => {
    if (state.ready || state.failed) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 1100);
    return () => window.clearInterval(id);
  }, [state.ready, state.failed]);

  if (state.ready) return children;
  const fraction = state.total ? state.loaded / state.total : 0;
  return (
    <section className="flex h-full min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background px-8 text-foreground" aria-label="Artwork loading screen">
      <h1 className="font-display text-3xl font-black uppercase">Shift Fight!</h1>
      {state.failed ? (
        <p role="status" aria-live="polite" className="font-mono text-xs font-bold uppercase tracking-normal">
          Artwork couldn't load
        </p>
      ) : (
        <p aria-hidden="true" className="max-w-full px-1 text-center font-mono text-xs font-bold uppercase tracking-normal">
          {LOADING_LINES[tick % LOADING_LINES.length]}
          <span className="animate-pulse">▮</span>
        </p>
      )}
      <div role="progressbar" aria-label="Loading artwork" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction * 100)} className="grid h-7 w-full max-w-64 grid-cols-16 gap-0.5 border-4 border-foreground bg-muted p-1">
        {Array.from({ length: 16 }, (_, i) => <span key={i} className={i < Math.floor(fraction * 16) ? "bg-gold" : "bg-muted"} />)}
      </div>
      {state.failed && <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}><RotateCw /> Retry</Button>}
    </section>
  );
}