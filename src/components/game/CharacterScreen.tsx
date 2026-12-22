import { useEffect, useRef, useState } from "react";
import { COSMETIC_SLOTS, HAIR_COLORS, HAIR_TIP_COLORS, HAIRSTYLES, PPE_STYLES, PRESENTATIONS, randomCharacter, SCRUB_STYLES, SKIN_TONES, TIPS_PRESENTATION, type CosmeticSlot, type PlayerCharacter } from "@/game/character";
import { buzz, playEquip } from "@/lib/sfx";
import machine from "@/assets/clock-in-machine.png.asset.json";
import plant from "@/assets/clock-in-plant.png.asset.json";
import cross from "@/assets/clock-in-cross.png.asset.json";
import logo from "@/assets/shift-fight-logo.png.asset.json";
import { Nurse } from "./Nurse";
import { NurseSparkles, useNurseSparkles, type SparkleZone } from "./NurseSparkles";

const SPARKLE_ZONE: Record<CosmeticSlot["key"], SparkleZone> = { scrubs: "body", hairstyle: "hair", hair: "hair", hairTips: "tips", skin: "face", shoes: "feet", ppe: "face" };

/** Presentation only: the route still owns saving and starting the shift. */
const PUNCH_STAMP_MS = 1100;
const CATEGORIES = [
  { key: "scrubs", name: "Scrubs", icon: "▣", options: SCRUB_STYLES },
  { key: "hairstyle", name: "Hair", icon: "♟", options: HAIRSTYLES },
  { key: "hair", name: "Hair colour", icon: "◕", options: HAIR_COLORS },
  { key: "skin", name: "Skin tone", icon: "◉", options: SKIN_TONES },
  { key: "ppe", name: "PPE", icon: "▱", options: PPE_STYLES },
] satisfies { key: CosmeticSlot["key"]; name: string; icon: string; options: typeof HAIR_COLORS }[];

export function CharacterScreen({ character, onChange, onConfirm, confirmLabel, shoes }: {
  character: PlayerCharacter; onChange: (c: PlayerCharacter) => void; onConfirm: (c: PlayerCharacter) => void;
  confirmLabel?: string | undefined; shoes?: string | undefined;
}) {
  const [category, setCategory] = useState<CosmeticSlot["key"]>("scrubs");
  const [page, setPage] = useState(0);
  const [showLocked, setShowLocked] = useState(false);
  const [punched, setPunched] = useState(false);
  const punchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (punchTimer.current) clearTimeout(punchTimer.current); }, []);
  const [burst, sparkle] = useNurseSparkles();
  const [hairPart, setHairPart] = useState<"base" | "tips">("base");
  const categories = CATEGORIES;
  const tab = categories.find(c => c.key === category) ?? CATEGORIES[0]!;
  // Hair tips live inside the Hair colour tab, and only for the presentation that has them.
  const canTip = tab.key === "hair" && character.presentation === TIPS_PRESENTATION;
  const active: { key: CosmeticSlot["key"]; options: typeof HAIR_COLORS } = canTip && hairPart === "tips" ? { key: "hairTips", options: HAIR_TIP_COLORS } : tab;
  const pages = Math.ceil(active.options.length / 8);
  const currentPage = Math.min(page, pages - 1);
  function cycle(direction: number) {
    const index = PRESENTATIONS.findIndex(p => p.key === character.presentation);
    const next = PRESENTATIONS[(index + direction + PRESENTATIONS.length) % PRESENTATIONS.length];
    if (next) { sparkle("all"); onChange({ ...character, presentation: next.key }); }
  }
  function punchIn() {
    if (punched) return;
    setPunched(true);
    playEquip();
    buzz([30, 40, 60]);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    punchTimer.current = setTimeout(() => onConfirm(character), reduced ? 0 : PUNCH_STAMP_MS);
  }
  return (
    <div className="custom-station flex h-full flex-col overflow-y-auto" data-punch-station>
      <div className="custom-content flex flex-col">
        <h1 className="custom-banner mx-4 mt-2 text-center font-display font-black uppercase">✦ Customise your nurse ✦</h1>
        <section className="custom-stage relative flex items-end justify-center" aria-label="Staff mirror">
          <div className="custom-spotlight" aria-hidden />
          <img src={cross.url} alt="" width={91} height={88} className="custom-cross absolute" />
          <img src={plant.url} alt="" width={149} height={198} className="custom-plant absolute" />
          <div className="custom-clock absolute text-center font-display font-black" role="img" aria-label="Shift starts 7 AM"><strong className="block text-2xl">07:00</strong><span className="text-[10px]">SHIFT STARTS</span></div>
          <button type="button" aria-label="Previous staff type" onClick={() => cycle(-1)} className="custom-arrow custom-prev absolute">‹</button>
          <div className="custom-nurse relative"><Nurse character={character} variant="preview" shoes={shoes} className="h-full" /><NurseSparkles burst={burst} /></div>
          <button type="button" aria-label="Next staff type" onClick={() => cycle(1)} className="custom-arrow custom-next absolute">›</button>
        </section>
        <section className="custom-identity mx-2 flex flex-wrap items-center gap-2 p-2" aria-label="Staff identity">
          <label className="custom-name flex min-w-0 flex-1 items-center px-2"><input aria-label="Employee name" value={character.name} maxLength={16} placeholder="Nurse name" onChange={e => onChange({ ...character, name: e.target.value })} className="min-w-0 w-full bg-transparent py-1 text-base font-black uppercase" /><span aria-hidden>✎</span></label>
          <div className="flex w-full items-center gap-1"><span className="shrink-0 text-[11px] font-black">Staff type:</span>{PRESENTATIONS.map(p => <button key={p.key} type="button" aria-pressed={character.presentation === p.key} onClick={() => { sparkle("all"); onChange({ ...character, presentation: p.key }); }} className={`custom-type flex-1 px-1 py-2 text-[10px] font-black ${character.presentation === p.key ? "custom-selected" : ""}`}>{p.icon} {p.name}</button>)}</div>
        </section>
        <section className="custom-selector mx-2 mt-2 p-2" aria-label="Uniform and essentials">
          <div className="grid grid-cols-5 gap-1" aria-label="Appearance categories">{categories.map(c => <button key={c.key} type="button" aria-pressed={tab.key === c.key} onClick={() => { setCategory(c.key); setPage(0); }} className={`custom-tab min-w-0 px-0.5 py-2 text-[9px] font-black ${tab.key === c.key ? "custom-tab-on" : ""}`}><span aria-hidden className="block text-xl leading-none">{c.icon}</span>{c.name}</button>)}</div>
          {canTip && <div className="mt-2 flex items-center gap-1" role="group" aria-label="Hair colour part"><span className="shrink-0 text-[11px] font-black">Colour:</span>{(["base", "tips"] as const).map(part => <button key={part} type="button" aria-pressed={hairPart === part} onClick={() => { setHairPart(part); setPage(0); }} className={`custom-type flex-1 px-1 py-1.5 text-[10px] font-black ${hairPart === part ? "custom-selected" : ""}`}>{part === "base" ? "Base" : "Tips"}</button>)}</div>}
          <div className="mt-3 grid grid-cols-[22px_minmax(0,1fr)_22px] items-center gap-1">
            <button type="button" aria-label="Previous options" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="custom-arrow text-xl disabled:opacity-40">‹</button>
            <div className="grid grid-cols-4 gap-1.5">{active.options.slice(currentPage * 8, currentPage * 8 + 8).map(o => <button key={o.key} type="button" aria-label={o.locked ? `${o.name} (locked)` : o.name} aria-pressed={character.cosmetics[active.key] === o.key} disabled={o.locked || punched} onClick={() => { sparkle(SPARKLE_ZONE[active.key]); onChange({ ...character, cosmetics: { ...character.cosmetics, [active.key]: o.key } }); }} className={`custom-option relative flex min-w-0 flex-col items-center justify-center gap-1 p-1 ${character.cosmetics[active.key] === o.key ? "custom-option-on" : ""}`}>
              <span className={`custom-sample ${active.key === "scrubs" ? "custom-scrub" : ""}`} style={o.color ? { background: o.color } : undefined} aria-hidden>{o.locked ? "🔒" : active.key === "ppe" ? "—" : ""}</span>
              <span className="text-[8px] font-black leading-tight">{o.name}</span>{character.cosmetics[active.key] === o.key && <span className="custom-tick absolute -right-1 -bottom-1" aria-hidden>✓</span>}
            </button>)}</div>
            <button type="button" aria-label="Next options" disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)} className="custom-arrow text-xl disabled:opacity-40">›</button>
          </div>
          <div className="mt-2 flex justify-center gap-2">{Array.from({ length: pages }, (_, i) => <button key={i} type="button" aria-label={`Options page ${i + 1}`} aria-pressed={currentPage === i} onClick={() => setPage(i)} className={`custom-dot ${currentPage === i ? "custom-dot-on" : ""}`} />)}</div>
        </section>
        <div className="mx-3 mt-2 flex justify-between gap-2 text-[10px] font-black"><button type="button" onClick={() => { sparkle("all"); onChange(randomCharacter(character.name)); }}>🎲 Randomise</button><button type="button" aria-expanded={showLocked} onClick={() => setShowLocked(!showLocked)}>🔒 Locked gear</button></div>
        {showLocked && <div className="custom-identity mx-3 mt-2 p-2 text-[10px]">{COSMETIC_SLOTS.flatMap(s => s.options.filter(o => o.locked).map(o => <p key={`${s.key}-${o.key}`}>{o.name} · Future purchase 🔒</p>))}</div>}
        <p className="mx-3 mt-2 text-[9px] font-bold">Shoes: standard issue unless equipped in the staff shop.</p>
      </div>
      <footer className="custom-footer sticky bottom-0 z-20 mt-auto flex items-end gap-2 px-2 pb-3 pt-8">
        <div className={`custom-machine relative shrink-0 ${punched ? "custom-punched" : ""}`} role="img" aria-label={punched ? "Time card punched" : "Time punch machine"}>
          <div className="custom-timecard absolute"><img src={logo.url} alt="" width={80} height={36} className="w-full" /><div className="custom-barcode" />{punched && <span className="custom-card-stamp" data-punch-stamp>Clocked in<br />07:00</span>}</div>
          <img src={machine.url} alt="" width={193} height={162} className="custom-machine-body relative w-full" />
          <span className="custom-machine-light absolute" />
        </div>
        <button type="button" onClick={punchIn} disabled={punched} className={`punch-lever custom-clock-in min-w-0 flex-1 py-4 font-display font-black uppercase ${punched ? "punch-lever-down" : ""}`}>{punched ? "Clocked in 07:00 ✔" : confirmLabel ?? "Clock in & start shift ▶"}</button>
      </footer>
    </div>
  );
}
