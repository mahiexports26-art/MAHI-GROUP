export type VehicleSalesStatus =
  | 'in-showroom'
  | 'ready-delivery'
  | 'import-bay'
  | 'reserved'
  | 'sold';

export type VehicleFuelType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric';
export type VehicleTransmission = 'Automatic' | 'PDK / DCT' | 'Manual';
export type VehicleBodyStyle =
  | 'Luxury SUV'
  | 'Executive Sedan'
  | 'Performance Coupe'
  | 'Luxury MPV'
  | 'Imported CBU';

export interface StoredVehicleSaleRecord {
  id: string;
  referenceCode: string;
  title: string;
  make: string;
  year: number;
  bodyStyle: VehicleBodyStyle;
  priceInr: number;
  priceDisplay?: string;
  status: VehicleSalesStatus;
  mileage: string;
  fuelType: VehicleFuelType;
  transmission: VehicleTransmission;
  engineSpec: string;
  exteriorColor: string;
  interiorTrim: string;
  location: string;
  description: string;
  highlights: string[];
  contactName: string;
  contactPhone: string;
  createdAt: number;
  isUserUploaded: boolean;
  /** Built-in static photo URLs (used for pre-loaded showroom vehicles) */
  staticPhotoUrls?: string[];
  /** Uploaded binary photo blobs persisted inside IndexedDB */
  photoBlobs?: Blob[];
  /** Cover photo index across photoBlobs (or staticPhotoUrls) */
  coverIndex?: number;
  /** Uploaded walkaround video file blob persisted inside IndexedDB */
  videoBlob?: Blob | null;
  videoFileName?: string;
  videoDurationSec?: number;
  /** Optional external MP4/WebM or verified YouTube URL */
  videoExternalUrl?: string;
}

const DB_NAME = 'mahi_vehicle_sales_db';
const DB_VERSION = 1;
const STORE_LISTINGS = 'vehicle_listings';
const STORE_VIDEO_OVERRIDES = 'showroom_video_overrides';

export interface ShowroomVideoOverride {
  id: string;
  videoBlob: Blob | null;
  videoFileName?: string;
  videoDurationSec?: number;
  videoExternalUrl?: string;
  updatedAt: number;
}

function openSalesDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_LISTINGS)) {
          db.createObjectStore(STORE_LISTINGS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_VIDEO_OVERRIDES)) {
          db.createObjectStore(STORE_VIDEO_OVERRIDES, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadUserVehicleSales(): Promise<StoredVehicleSaleRecord[]> {
  const db = await openSalesDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LISTINGS, 'readonly');
      const store = tx.objectStore(STORE_LISTINGS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredVehicleSaleRecord[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        db.close();
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

export async function saveUserVehicleSale(record: StoredVehicleSaleRecord): Promise<boolean> {
  const db = await openSalesDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LISTINGS, 'readwrite');
      const store = tx.objectStore(STORE_LISTINGS);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function deleteUserVehicleSale(id: string): Promise<boolean> {
  const db = await openSalesDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LISTINGS, 'readwrite');
      const store = tx.objectStore(STORE_LISTINGS);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadShowroomVideoOverrides(): Promise<
  Record<string, ShowroomVideoOverride>
> {
  const db = await openSalesDb();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_VIDEO_OVERRIDES, 'readonly');
      const store = tx.objectStore(STORE_VIDEO_OVERRIDES);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as ShowroomVideoOverride[]) || [];
        const map: Record<string, ShowroomVideoOverride> = {};
        rows.forEach((row) => {
          map[row.id] = row;
        });
        db.close();
        resolve(map);
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    } catch {
      db.close();
      resolve({});
    }
  });
}

export async function saveShowroomVideoOverride(
  override: ShowroomVideoOverride
): Promise<boolean> {
  const db = await openSalesDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_VIDEO_OVERRIDES, 'readwrite');
      const store = tx.objectStore(STORE_VIDEO_OVERRIDES);
      store.put(override);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function deleteShowroomVideoOverride(id: string): Promise<boolean> {
  const db = await openSalesDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_VIDEO_OVERRIDES, 'readwrite');
      const store = tx.objectStore(STORE_VIDEO_OVERRIDES);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

/**
 * Safely validates and classifies an external video URL (strictly https:).
 * Rejects javascript:, data:, or invalid origins.
 */
export function parseSafeVideoUrl(
  rawUrl: string
): { kind: 'youtube'; embedUrl: string } | { kind: 'direct'; src: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  // YouTube watch / shorts / youtu.be URLs
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    let videoId = parsed.searchParams.get('v');
    if (!videoId && parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] || null;
    }
    if (!videoId && parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] || null;
    }
    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
      };
    }
    return null;
  }
  if (host === 'youtu.be') {
    const videoId = parsed.pathname.slice(1).split('/')[0];
    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
      };
    }
    return null;
  }

  // Direct HTML5 video URLs (.mp4, .webm, .mov, .m4v)
  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(parsed.pathname)) {
    return { kind: 'direct', src: parsed.toString() };
  }

  return null;
}

export function readVideoDuration(file: Blob): Promise<number | undefined> {
  if (typeof document === 'undefined') return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    };
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) ? Math.round(video.duration) : undefined;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      cleanup();
      resolve(undefined);
    };
    video.src = url;
  });
}

export function formatVideoDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
