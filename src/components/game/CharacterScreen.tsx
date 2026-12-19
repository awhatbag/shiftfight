import { useEffect, useRef, useState } from "react";
import {
  COSMETIC_SLOTS,
  HAIR_COLORS,
  HAIR_TIP_COLORS,
  HAIRSTYLES,
  PPE_STYLES,
  PRESENTATIONS,
  randomCharacter,
  SCRUB_STYLES,
  SKIN_TONES,
  TIPS_PRESENTATION,
  type CosmeticOption,
  type CosmeticSlot,
  type PlayerCharacter,
} from "@/game/character";
import { buzz } from "@/lib/sfx";
import { Nurse } from "./Nurse";

/** How long the "clocked in" stamp shows before the shift (or shop) opens. */
const PUNCH_STAMP_MS = 650;
const SHIFT_START = { hours: "07", minutes: "00" };

function Shelf({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: CosmeticOption[];
  value: string | undefined;
  onPick: (key: string) => void;
}) {
  return (
    <div className="punch-shelf min-w-0 px-2 pb-2 pt-1.5">
      <p className="punch-tag px-1.5 py-0.5 text-[10px] uppercase">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            aria-label={o.locked ? `${o.name} (locked)` : o.name}
            aria-pressed={value === o.key}
            disabled={o.locked}
            onClick={() => onPick(o.key)}
            style={o.color ? { background: o.color } : undefined}
            className={`punch-swatch h-9 text-[10px] uppercase disabled:opacity-55 ${
              o.color ? "w-9" : "min-w-9 px-1.5"
            } ${value === o.key ? "punch-swatch-on" : ""}`}
          >
            {o.locked ? "🔒" : !o.color ? o.name.slice(0, 3) : ""}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CharacterScreen({
  character,
  onChange,
  onConfirm,
  confirmLabel,
  shoes,
}: {
  character: PlayerCharacter;
  onChange: (c: PlayerCharacter) => void;
  onConfirm: (c: PlayerCharacter) => void;
  confirmLabel?: string | undefined;
  /** equipped shop shoe — shoes are changed in the shop, not here */
  shoes?: string | undefined;
}) {
  const [showLocked, setShowLocked] = useState(false);
  const [punched, setPunched] = useState(false);
  const punchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stampRow = useRef<HTMLDivElement | null>(null);

  useEffect(
    () => () => {
      if (punchTimer.current) clearTimeout(punchTimer.current);
    },
    [],
  );

  function setCosmetic(slot: CosmeticSlot["key"], key: string) {
    onChange({ ...character, cosmetics: { ...character.cosmetics, [slot]: key } });
  }

  function punchIn() {
    if (punched) return;
    setPunched(true);
    buzz([30, 40, 60]);
    stampRow.current?.scrollIntoView({ block: "center" });
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    punchTimer.current = setTimeout(() => onConfirm(character), reduced ? 0 : PUNCH_STAMP_MS);
  }

  const lockedGear = COSMETIC_SLOTS.flatMap((s) =>
    s.options.filter((o) => o.locked).map((o) => ({ slot: s.name, option: o })),
  );

  return (
    <div className="punch-wall flex h-full flex-col overflow-y-auto" data-punch-station>
      <div className="flex flex-col gap-3 p-3">
        {/* Wall-mounted time recorder */}
        <header className="punch-recorder grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-2">
          <h1 className="punch-plate min-w-0 px-2 py-2 text-[9px] uppercase leading-relaxed">
            Ward 4 · Staff entrance
          </h1>
          <div
            className="punch-led shrink-0 px-2 py-1 text-xl leading-none"
            role="img"
            aria-label="Shift starts 7 AM"
          >
            {SHIFT_START.hours}
            <span className="punch-colon">:</span>
            {SHIFT_START.minutes}
            <span className="ml-1 text-[10px]">AM</span>
          </div>
        </header>

        {/* Staff mirror — stays in view while trying things on */}
        <div className="sticky top-0 z-10 -mt-2 bg-[var(--punch-wall)] pt-2">
          <div className="punch-mirror mx-auto grid h-32 w-full place-items-center min-[400px]:h-40">
            <span className="punch-tag absolute left-1.5 top-1.5 px-1.5 py-0.5 text-[9px] uppercase">
              Staff mirror
            </span>
            <Nurse character={character} variant="preview" shoes={shoes} className="h-28 min-[400px]:h-36" />
          </div>
        </div>

        {/* Employee attendance card */}
        <section className="punch-card px-3 pb-3 pt-2" aria-label="Time card">
          <p className="punch-card-head pb-1 text-center text-[11px] uppercase leading-tight">
            Shift Memorial Hospital
            <span className="block text-[9px]">Employee attendance card</span>
          </p>

          <label className="mt-2 block text-[10px] font-black uppercase tracking-widest">
            Employee name
            <input
              value={character.name}
              maxLength={16}
              placeholder="Nurse name"
              onChange={(e) => onChange({ ...character, name: e.target.value })}
              className="punch-line mt-0.5 block w-full px-1 py-1 text-lg"
            />
          </label>

          <p className="mt-3 text-[10px] font-black uppercase tracking-widest">Staff type</p>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {PRESENTATIONS.map((p) => {
              const on = character.presentation === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ ...character, presentation: p.key })}
                  className={`punch-check min-w-0 px-1 py-2 text-[10px] uppercase leading-tight ${
                    on ? "punch-check-on" : ""
                  }`}
                >
                  <span aria-hidden className="block text-base leading-none">{on ? "☒" : "☐"}</span>
                  {p.name}
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-[10px] font-black uppercase">
            <span>Day shift · In</span>
            <span className="border-b-2 border-dotted border-current" />
          </div>
          <div ref={stampRow} className="relative h-10">
            {punched && (
              <span
                className="punch-stamp absolute right-2 top-0 px-2 py-1 text-xs uppercase"
                data-punch-stamp
              >
                Clocked in {SHIFT_START.hours}:{SHIFT_START.minutes}
              </span>
            )}
          </div>
        </section>

        {/* Locker rack */}
        <section className="punch-rack flex flex-col gap-2 p-2" aria-label="Uniform and essentials">
          <p className="punch-plate self-start px-2 py-1 text-[8px] uppercase">
            Uniform &amp; essentials
          </p>
          <Shelf
            label="Scrubs"
            options={SCRUB_STYLES}
            value={character.cosmetics.scrubs}
            onPick={(k) => setCosmetic("scrubs", k)}
          />
          <div className="punch-shelf min-w-0 px-2 pb-2 pt-1.5">
            <p className="punch-tag px-1.5 py-0.5 text-[10px] uppercase">Shoes</p>
            <p className="mt-1.5 text-[11px] font-black uppercase leading-tight">
              👟 Standard issue. Swap them in the staff shop.
            </p>
          </div>
          <Shelf
            label="Hairstyle"
            options={HAIRSTYLES}
            value={character.cosmetics.hairstyle}
            onPick={(k) => setCosmetic("hairstyle", k)}
          />
          <Shelf
            label="Hair colour"
            options={HAIR_COLORS}
            value={character.cosmetics.hair}
            onPick={(k) => setCosmetic("hair", k)}
          />
          {character.presentation === TIPS_PRESENTATION && (
            <Shelf
              label="Hair tips"
              options={HAIR_TIP_COLORS}
              value={character.cosmetics.hairTips ?? "purple"}
              onPick={(k) => setCosmetic("hairTips", k)}
            />
          )}
          <Shelf
            label="Skin colour"
            options={SKIN_TONES}
            value={character.cosmetics.skin}
            onPick={(k) => setCosmetic("skin", k)}
          />
          <Shelf
            label="PPE"
            options={PPE_STYLES}
            value={character.cosmetics.ppe}
            onPick={(k) => setCosmetic("ppe", k)}
          />
        </section>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChange(randomCharacter(character.name))}
            className="punch-key py-3 font-display text-sm font-black uppercase"
          >
            🎲 Randomise
          </button>
          <button
            type="button"
            aria-expanded={showLocked}
            onClick={() => setShowLocked((c) => !c)}
            className="punch-key py-3 font-display text-sm font-black uppercase"
          >
            🔒 Locked gear
          </button>
        </div>

        {showLocked && (
          <div className="punch-card space-y-1 px-3 py-2">
            <p className="punch-card-head pb-1 text-[11px] uppercase">Coming to the staff shop</p>
            {lockedGear.map(({ slot, option }) => (
              <p
                key={`${slot}-${option.key}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-xs font-black uppercase"
              >
                <span className="min-w-0 truncate">
                  {option.name} · {slot}
                </span>
                <span>Future purchase 🔒</span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Punch lever — always within thumb reach */}
      <div className="punch-footer sticky bottom-0 z-20 mt-auto px-3 pb-3 pt-6">
        <button
          type="button"
          onClick={punchIn}
          disabled={punched}
          className={`punch-lever w-full py-4 font-display text-xl font-black uppercase tracking-wide ${
            punched ? "punch-lever-down" : ""
          }`}
        >
          {punched ? "Ka-chunk! ✔" : (confirmLabel ?? "Punch card & clock in 🔔")}
        </button>
      </div>
    </div>
  );
}
