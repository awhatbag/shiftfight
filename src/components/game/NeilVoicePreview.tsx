import { useEffect, useRef } from "react";
import { playNeilDialogue } from "@/lib/sfx";

/** Preview uses the actual dialogue voice and cancels when its screen closes. */
export function NeilVoicePreview({ className }: { className: string }) {
  const cancel = useRef<(() => void) | null>(null);
  useEffect(() => () => cancel.current?.(), []);
  return <button type="button" className={className} onClick={() => {
    cancel.current?.();
    cancel.current = playNeilDialogue();
  }}>Test Voice</button>;
}