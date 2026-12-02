/**
 * Preloads and caches local SVG garden sprites cleanly with safe fallback when offline/headless.
 */
export class SpriteManager {
  constructor() {
    this.cache = new Map();
  }

  loadAll(manifestEntries = []) {
    if (typeof Image === 'undefined') return Promise.resolve();
    const promises = manifestEntries.map((entry) => this.load(entry.id, entry.src));
    return Promise.allSettled(promises);
  }

  load(id, src) {
    if (typeof Image === 'undefined') return Promise.resolve(null);
    if (this.cache.has(id)) return Promise.resolve(this.cache.get(id));

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.cache.set(id, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  get(id) {
    return this.cache.get(id) || null;
  }
}
