/** Include future supplied artwork automatically, without fetching audio or source maps. */
const pointers = import.meta.glob<{ url: string; content_type: string }>("/src/assets/**/*.asset.json", {
  eager: true, import: "default",
});
const bundled = import.meta.glob<string>("/src/assets/**/*.{png,jpg,jpeg,webp,avif,gif}", {
  eager: true, query: "?url", import: "default",
});
const entries = [
  ...Object.entries(pointers).filter(([, asset]) => asset.content_type.startsWith("image/")).map(([path, asset]) => [path, asset.url] as const),
  ...Object.entries(bundled),
];

// Boss artwork waits until a boss is requested, so early shifts don't download it.
export const commonArtwork = [...new Set(entries.filter(([path]) => !path.includes("/boss/")).map(([, url]) => url))];
export const bossArtwork = [...new Set(entries.filter(([path]) => path.includes("/boss/")).map(([, url]) => url))];