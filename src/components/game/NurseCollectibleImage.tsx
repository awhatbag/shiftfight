import buttonArt from '@/assets/boss/nurse_special_button.png.asset.json';
import avocadoArt from '@/assets/avocado1.png.asset.json';
import gooseArt from '@/assets/boss/goose_special_icon.png.asset.json';
import pillowArt from '@/assets/pillow1.png.asset.json';
import type { SpecialId } from '@/game/nurseAbilities';
import { NURSE_COLLECTIBLES } from '@/game/nurseCollectibles';

const ART = {
  avocado: { src: avocadoArt.url, size: 'h-[62%] w-[62%]' },
  goose: { src: gooseArt.url, size: 'h-[76%] w-[76%]' },
  pillow: { src: pillowArt.url, size: 'h-[64%] w-[64%]' },
};

/** Presentation only: the blue artwork is not an activatable button here. */
export function NurseCollectibleImage({ id, className = '' }: { id: SpecialId; className?: string }) {
  const art = ART[id];
  const name = NURSE_COLLECTIBLES.find(item => item.id === id)?.name;
  return <span role="img" aria-label={name} data-collectible={id} className={`relative inline-grid aspect-square shrink-0 place-items-center [image-rendering:pixelated] ${className}`}>
    <img src={buttonArt.url} alt="" draggable={false} className="h-full w-full object-contain" />
    <img src={art.src} alt="" draggable={false} className={`absolute object-contain ${art.size}`} />
  </span>;
}