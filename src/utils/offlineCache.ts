import { registerSW } from 'virtual:pwa-register';

export const BROCHURE_CACHE_NAME = 'mahi-brochure-pdf-cache';
export const IMAGERY_CACHE_NAME = 'mahi-static-imagery-cache';

export const STATIC_BROCHURE_PDF_URL = '/Mahi-Group-India-Brochure-2026.pdf';
export const GENERATED_BROCHURE_CACHE_KEY = '/cached-brochure/Mahi-Group-India-Brochure-2026.pdf';

/**
 * High-priority brand, leadership, hero, and division assets warmed politely on idle.
 */
const CORE_IDLE_IMAGES: readonly string[] = [
  '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg',
  '/assets/aistudio/IMG-20261124-WA9083_8eb5e4e3.jpg',
  '/src/assets/images/division_manpower_1795516596577.jpg',
  '/src/assets/images/division_realestate_1795516597239.jpg',
  '/src/assets/images/division_cars_1795516597169.jpg',
  '/src/assets/images/exports_logistics_terminal_1795528038226.jpg',
  '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
];

/**
 * Full offline field-visit imagery bundle: brochure spreads, North Bangalore
 * real estate plots/villas, corridor map, division showcase, and ISO plaques.
 */
export const ESSENTIAL_OFFLINE_IMAGES: readonly string[] = Array.from(
  new Set([
    ...CORE_IDLE_IMAGES,
    '/src/assets/images/hero_mahi_enterprise_1795516596064.jpg',
    '/src/assets/images/hero_mahi_group_front_1795529917784.jpg',
    '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
    '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
    '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
    '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
    '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
    '/src/assets/images/moving_export_goods_port_cargo_1795887547915.jpg',
    '/src/assets/images/export_corridor_map_india_1795888091105.jpg',
    '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg',
    '/src/assets/images/realestate_devanahalli_industrial_land_1795721367632.jpg',
    '/src/assets/images/realestate_devanahalli_nandi_farmland_1795721368113.jpg',
    '/src/assets/images/realestate_devanahalli_villa_plots_1795721367251.jpg',
    '/src/assets/images/cert_iso_9001_plaque_1795888883868.jpg',
    '/src/assets/images/cert_global_export_accreditation_1795888884337.jpg',
  ])
);

export interface OfflineCacheSnapshot {
  supported: boolean;
  cachedCount: number;
  totalCount: number;
  brochureCached: boolean;
  isComplete: boolean;
}

export interface PwaUpdateState {
  offlineReady: boolean;
  needRefresh: boolean;
}

type UpdateListener = (state: PwaUpdateState) => void;
const updateListeners = new Set<UpdateListener>();

let swState: PwaUpdateState = { offlineReady: false, needRefresh: false };
let triggerSwUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swInitialized = false;

function emitSwState() {
  for (const listener of updateListeners) {
    listener({ ...swState });
  }
}

export function subscribePwaUpdateState(listener: UpdateListener): () => void {
  updateListeners.add(listener);
  listener({ ...swState });
  return () => {
    updateListeners.delete(listener);
  };
}

export function dismissPwaUpdateBanner() {
  swState = { offlineReady: false, needRefresh: false };
  emitSwState();
}

export async function applyPwaUpdate(): Promise<void> {
  if (triggerSwUpdate) {
    await triggerSwUpdate(true);
    return;
  }
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

function isCacheStorageAvailable(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

async function cacheSingleUrl(cache: Cache, url: string): Promise<boolean> {
  try {
    const existing = await cache.match(url, { ignoreSearch: true });
    if (existing) return true;
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) return false;
    await cache.put(url, response.clone());
    return true;
  } catch {
    return false;
  }
}

async function cacheUrlsWithConcurrency(
  cache: Cache,
  urls: readonly string[],
  concurrency: number,
  onEachSettled?: (url: string, ok: boolean) => void
): Promise<void> {
  let cursor = 0;
  const worker = async () => {
    while (cursor < urls.length) {
      const idx = cursor;
      cursor += 1;
      const url = urls[idx];
      const ok = await cacheSingleUrl(cache, url);
      onEachSettled?.(url, ok);
    }
  };
  const workers = Array.from({ length: Math.min(concurrency, urls.length) }, () => worker());
  await Promise.all(workers);
}

export async function storeGeneratedBrochureInCache(blob: Blob): Promise<void> {
  if (!isCacheStorageAvailable()) return;
  try {
    const cache = await caches.open(BROCHURE_CACHE_NAME);
    const response = new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'X-Mahi-Brochure-Source': 'generated',
      },
    });
    await cache.put(GENERATED_BROCHURE_CACHE_KEY, response);
  } catch {
    // Ignore quota or restricted-context Cache Storage errors
  }
}

export async function readCachedBrochureBlob(): Promise<Blob | null> {
  if (!isCacheStorageAvailable()) return null;
  try {
    const cache = await caches.open(BROCHURE_CACHE_NAME);
    const generatedHit = await cache.match(GENERATED_BROCHURE_CACHE_KEY);
    if (generatedHit) {
      return await generatedHit.blob();
    }
    const staticHit =
      (await cache.match(STATIC_BROCHURE_PDF_URL, { ignoreSearch: true })) ??
      (await caches.match(STATIC_BROCHURE_PDF_URL, { ignoreSearch: true }));
    if (staticHit) {
      return await staticHit.blob();
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export async function getOfflineCacheSnapshot(): Promise<OfflineCacheSnapshot> {
  const totalCount = ESSENTIAL_OFFLINE_IMAGES.length + 1; // +1 for corporate brochure PDF
  if (!isCacheStorageAvailable()) {
    return {
      supported: false,
      cachedCount: 0,
      totalCount,
      brochureCached: false,
      isComplete: false,
    };
  }

  try {
    const [brochureCache, imageryCache] = await Promise.all([
      caches.open(BROCHURE_CACHE_NAME),
      caches.open(IMAGERY_CACHE_NAME),
    ]);

    const brochureMatch =
      (await brochureCache.match(GENERATED_BROCHURE_CACHE_KEY)) ??
      (await brochureCache.match(STATIC_BROCHURE_PDF_URL, { ignoreSearch: true })) ??
      (await caches.match(STATIC_BROCHURE_PDF_URL, { ignoreSearch: true }));
    const brochureCached = Boolean(brochureMatch);

    const imageChecks = await Promise.all(
      ESSENTIAL_OFFLINE_IMAGES.map(async (url) => {
        const hit =
          (await imageryCache.match(url, { ignoreSearch: true })) ??
          (await caches.match(url, { ignoreSearch: true }));
        return Boolean(hit);
      })
    );

    const cachedImages = imageChecks.filter(Boolean).length;
    const cachedCount = cachedImages + (brochureCached ? 1 : 0);

    return {
      supported: true,
      cachedCount,
      totalCount,
      brochureCached,
      isComplete: brochureCached && cachedImages === ESSENTIAL_OFFLINE_IMAGES.length,
    };
  } catch {
    return {
      supported: false,
      cachedCount: 0,
      totalCount,
      brochureCached: false,
      isComplete: false,
    };
  }
}

export async function warmEssentialOfflineAssets(
  onProgress?: (completed: number, total: number) => void
): Promise<OfflineCacheSnapshot> {
  const total = ESSENTIAL_OFFLINE_IMAGES.length + 1;
  if (!isCacheStorageAvailable()) {
    return {
      supported: false,
      cachedCount: 0,
      totalCount: total,
      brochureCached: false,
      isComplete: false,
    };
  }

  let completed = 0;
  onProgress?.(0, total);

  try {
    const [brochureCache, imageryCache] = await Promise.all([
      caches.open(BROCHURE_CACHE_NAME),
      caches.open(IMAGERY_CACHE_NAME),
    ]);

    await cacheSingleUrl(brochureCache, STATIC_BROCHURE_PDF_URL);
    completed += 1;
    onProgress?.(completed, total);

    await cacheUrlsWithConcurrency(imageryCache, ESSENTIAL_OFFLINE_IMAGES, 3, () => {
      completed += 1;
      onProgress?.(completed, total);
    });
  } catch {
    // Partial caching is still usable offline
  }

  return getOfflineCacheSnapshot();
}

function shouldSkipBackgroundWarmup(): boolean {
  if (typeof navigator === 'undefined') return true;
  if (navigator.onLine === false) return true;
  const conn = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  if (conn?.saveData) return true;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return true;
  return false;
}

function scheduleSilentEssentialWarmup() {
  if (typeof window === 'undefined' || !isCacheStorageAvailable()) return;

  const runWarmup = async () => {
    if (shouldSkipBackgroundWarmup()) return;
    try {
      const [brochureCache, imageryCache] = await Promise.all([
        caches.open(BROCHURE_CACHE_NAME),
        caches.open(IMAGERY_CACHE_NAME),
      ]);
      await cacheSingleUrl(brochureCache, STATIC_BROCHURE_PDF_URL);
      await cacheUrlsWithConcurrency(imageryCache, CORE_IDLE_IMAGES, 2);
    } catch {
      // Quietly ignore background warmup failures
    }
  };

  const triggerWhenIdle = () => {
    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    if (typeof ric === 'function') {
      ric(() => {
        void runWarmup();
      }, { timeout: 5000 });
    } else {
      window.setTimeout(() => {
        void runWarmup();
      }, 3200);
    }
  };

  if (document.readyState === 'complete') {
    triggerWhenIdle();
  } else {
    window.addEventListener('load', triggerWhenIdle, { once: true });
  }
}

export function initPwaServiceWorker() {
  if (swInitialized || typeof window === 'undefined') return;
  swInitialized = true;

  if ('serviceWorker' in navigator) {
    try {
      triggerSwUpdate = registerSW({
        immediate: true,
        onOfflineReady() {
          swState = { ...swState, offlineReady: true };
          emitSwState();
        },
        onNeedRefresh() {
          swState = { ...swState, needRefresh: true };
          emitSwState();
        },
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;
          // Periodically check for updated brochure/app bundles during long field sessions
          window.setInterval(() => {
            if (navigator.onLine) {
              void registration.update().catch(() => undefined);
            }
          }, 60 * 60 * 1000);
        },
        onRegisterError() {
          // Silently ignore in restricted preview sandboxes that block Service Workers
        },
      });
    } catch {
      // Non-fatal in unsupported contexts
    }
  }

  scheduleSilentEssentialWarmup();
}
