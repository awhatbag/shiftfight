import { useEffect, useRef } from "react";
import pagerAsset from "@/assets/bonus-pager.png.asset.json";
import pagerWordsAsset from "@/assets/bonus-pager-words.png.asset.json";
import pagerLightAsset from "@/assets/bonus-pager-light.png.asset.json";
import { playPager } from "@/lib/sfx";

export const PAGER_ALERT_MS = 1600;

/** Brief supplied-art pager alert before the existing bonus-game instructions. */
export function PagerAlert({ onDone }: { onDone: () => void }) {
  const doneRef = useRef(onDone);
  const playedRef = useRef(false);
  doneRef.current = onDone;

  useEffect(() => {
    if (!playedRef.current) {
      playedRef.current = true;
      playPager();
    }
    const timer = window.setTimeout(() => doneRef.current(), PAGER_ALERT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 grid place-items-center bg-background/55 p-5"
      role="status"
      aria-live="polite"
      aria-label="Bonus task pager alert"
      data-pager-alert
    >
      <div className="pager-alert relative w-full max-w-[370px] select-none">
        <img
          src={pagerAsset.url}
          alt="Pager displaying Bonus Task"
          className="relative block h-auto w-full [image-rendering:pixelated]"
          draggable={false}
        />
        <img
          src={pagerWordsAsset.url}
          alt=""
          aria-hidden="true"
          data-pager-words
          className="pager-words pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
          draggable={false}
        />
        <img
          src={pagerLightAsset.url}
          alt=""
          aria-hidden="true"
          data-pager-light
          className="pager-light pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
          draggable={false}
        />
      </div>
    </div>
  );
}
