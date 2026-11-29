import { useEffect, useState, type ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { preloadArtwork } from "@/lib/assetPreloader";

/** Mount gameplay only after artwork is fetched and decoded; loading never runs its clocks. */
export function ArtworkLoadingGate({ artwork, children }: { artwork: readonly string[]; children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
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

  if (state.ready) return children;
  const fraction = state.total ? state.loaded / state.total : 0;
  return (
    <section className="flex h-full min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background px-8 text-foreground" aria-label="Artwork loading screen">
      <h1 className="font-display text-3xl font-black uppercase">Shift Fight!</h1>
      <p role="status" aria-live="polite" className="font-mono text-sm font-bold uppercase tracking-normal">
        {state.failed ? "Artwork couldn't load" : "Loading…"}
      </p>
      <div role="progressbar" aria-label="Loading artwork" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction * 100)} className="grid h-7 w-full max-w-64 grid-cols-16 gap-0.5 border-4 border-foreground bg-muted p-1">
        {Array.from({ length: 16 }, (_, i) => <span key={i} className={i < Math.floor(fraction * 16) ? "bg-gold" : "bg-muted"} />)}
      </div>
      {state.failed && <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}><RotateCw /> Retry</Button>}
    </section>
  );
}