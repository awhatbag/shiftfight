/** Share successful requests across screens; failed requests remain retryable. */
export function createImagePreloader(load: (url: string) => Promise<void>, concurrency = 4) {
  const requests = new Map<string, Promise<void>>();
  function image(url: string) {
    const existing = requests.get(url);
    if (existing) return existing;
    const request = Promise.resolve().then(() => load(url)).catch((error: unknown) => {
      requests.delete(url);
      throw error;
    });
    requests.set(url, request);
    return request;
  }
  return async (urls: readonly string[], progress: (loaded: number, total: number) => void) => {
    const unique = [...new Set(urls)];
    let cursor = 0;
    let loaded = 0;
    const failed: string[] = [];
    progress(0, unique.length);
    await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), unique.length) }, async () => {
      while (cursor < unique.length) {
        const url = unique[cursor++];
        if (!url) continue;
        try { await image(url); loaded++; } catch { failed.push(url); }
        progress(loaded, unique.length);
      }
    }));
    return failed;
  };
}

function decodeImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timeout = window.setTimeout(() => finish(new Error("Artwork request timed out")), 30000);
    function finish(error?: unknown) {
      window.clearTimeout(timeout);
      image.onload = null;
      image.onerror = null;
      if (error) reject(error); else resolve();
    }
    image.onload = () => { void image.decode().then(() => finish(), finish); };
    image.onerror = () => finish(new Error("Artwork could not load"));
    image.src = url;
  });
}

// Do not pin every decoded atlas in JS memory on mobile; the browser owns eviction.
export const preloadArtwork = createImagePreloader(decodeImage);