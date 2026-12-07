import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CATALOG_ITEMS, CatalogItem } from '../data/enterpriseData';

const WISHLIST_IDS_STORAGE_KEY = 'mahi_catalog_wishlist_ids_v1';
const WISHLIST_PINNED_STORAGE_KEY = 'mahi_catalog_wishlist_pinned_v1';

const VALID_ITEM_ID_SET = new Set(CATALOG_ITEMS.map((item) => item.id));

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WISHLIST_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: string[] = [];
    for (const entry of parsed) {
      if (typeof entry === 'string' && VALID_ITEM_ID_SET.has(entry) && !seen.has(entry)) {
        seen.add(entry);
        valid.push(entry);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

function readStoredPinned(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(WISHLIST_PINNED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface WishlistContextValue {
  savedIds: string[];
  savedItems: CatalogItem[];
  count: number;
  isSidebarOpen: boolean;
  isSidebarPinned: boolean;
  lastChangedId: string | null;
  isWishlisted: (itemId: string) => boolean;
  toggleWishlist: (itemId: string) => boolean;
  addToWishlist: (itemId: string) => void;
  removeFromWishlist: (itemId: string) => void;
  clearWishlist: () => void;
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  togglePinSidebar: () => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<string[]>(() => readStoredIds());
  const [isSidebarPinned, setIsSidebarPinned] = useState<boolean>(() => readStoredPinned());
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    // Reopen automatically only if the user previously pinned the sidebar on desktop
    return readStoredPinned() && window.innerWidth >= 1024;
  });
  const [lastChangedId, setLastChangedId] = useState<string | null>(null);

  // Persist wishlist IDs to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(WISHLIST_IDS_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore quota / restricted storage errors
    }
  }, [savedIds]);

  // Persist sidebar pin preference to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (isSidebarPinned) {
        window.localStorage.setItem(WISHLIST_PINNED_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(WISHLIST_PINNED_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isSidebarPinned]);

  // Keep wishlist synced across browser tabs via storage events
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key === WISHLIST_IDS_STORAGE_KEY) {
        setSavedIds(readStoredIds());
      } else if (event.key === WISHLIST_PINNED_STORAGE_KEY) {
        setIsSidebarPinned(readStoredPinned());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const savedIdSet = useMemo(() => new Set(savedIds), [savedIds]);

  const savedItems = useMemo(
    () =>
      savedIds
        .map((id) => CATALOG_ITEMS.find((item) => item.id === id))
        .filter((item): item is CatalogItem => Boolean(item)),
    [savedIds]
  );

  const isWishlisted = useCallback(
    (itemId: string) => savedIdSet.has(itemId),
    [savedIdSet]
  );

  const triggerHighlight = useCallback((itemId: string) => {
    setLastChangedId(itemId);
    window.setTimeout(() => {
      setLastChangedId((prev) => (prev === itemId ? null : prev));
    }, 650);
  }, []);

  const addToWishlist = useCallback(
    (itemId: string) => {
      if (!VALID_ITEM_ID_SET.has(itemId)) return;
      setSavedIds((prev) => (prev.includes(itemId) ? prev : [itemId, ...prev]));
      triggerHighlight(itemId);
    },
    [triggerHighlight]
  );

  const removeFromWishlist = useCallback((itemId: string) => {
    setSavedIds((prev) => prev.filter((id) => id !== itemId));
  }, []);

  const toggleWishlist = useCallback(
    (itemId: string): boolean => {
      if (!VALID_ITEM_ID_SET.has(itemId)) return false;
      let added = false;
      setSavedIds((prev) => {
        if (prev.includes(itemId)) {
          added = false;
          return prev.filter((id) => id !== itemId);
        }
        added = true;
        return [itemId, ...prev];
      });
      triggerHighlight(itemId);
      return added;
    },
    [triggerHighlight]
  );

  const clearWishlist = useCallback(() => {
    setSavedIds([]);
  }, []);

  const openSidebar = useCallback(() => setIsSidebarOpen(true), []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    setIsSidebarPinned(false);
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => {
      if (prev) {
        setIsSidebarPinned(false);
      }
      return !prev;
    });
  }, []);

  const togglePinSidebar = useCallback(() => {
    setIsSidebarPinned((prev) => {
      const next = !prev;
      if (next) {
        setIsSidebarOpen(true);
      }
      return next;
    });
  }, []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      savedIds,
      savedItems,
      count: savedItems.length,
      isSidebarOpen,
      isSidebarPinned,
      lastChangedId,
      isWishlisted,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      clearWishlist,
      openSidebar,
      closeSidebar,
      toggleSidebar,
      togglePinSidebar,
    }),
    [
      savedIds,
      savedItems,
      isSidebarOpen,
      isSidebarPinned,
      lastChangedId,
      isWishlisted,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      clearWishlist,
      openSidebar,
      closeSidebar,
      toggleSidebar,
      togglePinSidebar,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return ctx;
}
