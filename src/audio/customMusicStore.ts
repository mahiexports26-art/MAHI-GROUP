// Lightweight IndexedDB store for an optional user-uploaded background audio track.

const DB_NAME = 'mahi_group_custom_audio_v1';
const STORE_NAME = 'tracks';
const TRACK_KEY = 'active_bg_track';

export interface StoredCustomTrack {
  name: string;
  mimeType: string;
  blob: Blob;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open audio DB'));
  });
}

export async function saveCustomBackgroundTrack(file: File): Promise<StoredCustomTrack> {
  const record: StoredCustomTrack = {
    name: file.name,
    mimeType: file.type || 'audio/mpeg',
    blob: file,
    updatedAt: Date.now(),
  };
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, TRACK_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save audio track'));
    };
  });
}

export async function loadCustomBackgroundTrack(): Promise<StoredCustomTrack | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(TRACK_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredCustomTrack | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read audio track'));
      };
    });
  } catch {
    return null;
  }
}

export async function clearCustomBackgroundTrack(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(TRACK_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to remove audio track'));
      };
    });
  } catch {
    // Ignore storage cleanup issues
  }
}
