import { supabase } from "@/integrations/supabase/client";

// ═══════════════════════════════════════════════
// Chain detection & display names
// ═══════════════════════════════════════════════

export const CHAIN_DISPLAY_NAMES: Record<string, string> = {
  cinescape: "Cinescape",
  grand: "Grand Cinemas",
  vox: "VOX Cinemas",
  sky: "Sky Cinemas",
  ozone: "Ozone Cinema",      
};

export const CHAIN_KEYS = ["cinescape", "grand", "vox", "sky", "ozone"] as const;
export type ChainKey = (typeof CHAIN_KEYS)[number];

/** Detect chain key from cinema brand name */
export const detectChainKey = (cinemaName: string): string => {
  const lower = cinemaName.toLowerCase();
  if (lower.includes("grand")) return "grand";
  if (lower.includes("cinescape")) return "cinescape";
  if (lower.includes("vox")) return "vox";
  if (lower.includes("sky")) return "sky";
  if (lower.includes("ozone")) return "ozone";
  return "";
};

// ═══════════════════════════════════════════════
// Default / fallback prices (used if DB is empty)
// ═══════════════════════════════════════════════

const DEFAULT_CINEMA_PRICES: Record<string, Record<string, number>> = {
  cinescape: {
    Standard: 3.5,
    ELEVEN: 3.5,
    VIP: 8,
    "4DX": 8,
    Dolby: 4.5,
    IMAX: 4,
    "Screen X": 4.5,
    SKYLINE: 5,
  },
  grand: {
    Standard: 3.5,
    VIP: 10,
    "G-Class": 10,
    Gclass: 10,
    Dolby: 3.5,
    Atom: 3.5,
  },
  vox: {
    Standard: 4,
    IMAX: 6.5,
    Theatre: 11,
    Theater: 11,
    MAX: 5,
    Kids: 3.5,
  },
  sky: {
    Standard: 3.5,
    VIP: 10,
  },
  ozone: {
    Standard: 3.5,
    VIP: 8,
  },
};

export const getDefaultPrices = () => structuredClone(DEFAULT_CINEMA_PRICES);

// ═══════════════════════════════════════════════
// In-memory cache for the public site
// ═══════════════════════════════════════════════

let priceCache: Record<string, Record<string, number>> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/** Fetch all prices from Supabase, grouped by chain */
export const fetchPrices = async (): Promise<Record<string, Record<string, number>>> => {
  try {
    const { data, error } = await supabase
      .from("experience_prices")
      .select("chain_key, screen_type, price");

    if (error) throw error;

    if (!data || data.length === 0) {
      return getDefaultPrices();
    }

    const grouped: Record<string, Record<string, number>> = {};
    for (const row of data) {
      if (!grouped[row.chain_key]) {
        grouped[row.chain_key] = {};
      }
      grouped[row.chain_key][row.screen_type] = Number(row.price);
    }
    return grouped;
  } catch (err) {
    console.error("Error fetching prices:", err);
    return getDefaultPrices();
  }
};

/** Get prices with caching (for public pages) */
export const getCachedPrices = async (): Promise<Record<string, Record<string, number>>> => {
  const now = Date.now();
  if (priceCache && now - cacheTimestamp < CACHE_TTL) {
    return priceCache;
  }
  priceCache = await fetchPrices();
  cacheTimestamp = now;
  return priceCache;
};

/** Invalidate cache (call after admin saves) */
export const invalidatePriceCache = () => {
  priceCache = null;
  cacheTimestamp = 0;
};

// ═══════════════════════════════════════════════
// Sync getPrice for ShowtimeSelector (uses cache)
// ═══════════════════════════════════════════════

let syncPrices: Record<string, Record<string, number>> = getDefaultPrices();

/** Initialize sync prices — call once on app load or in ShowtimeSelector */
/** Initialize sync prices — call once on app load or in ShowtimeSelector */
export const initPrices = async () => {
  syncPrices = await fetchPrices();
  return syncPrices;
};

/** Synchronous getPrice — uses whatever was last fetched */
export const getPrice = (cinemaName: string, screenType: string): number | null => {
  const chain = detectChainKey(cinemaName);
  if (!chain) return null;
  const chainPrices = syncPrices[chain];
  if (!chainPrices) return null;

  if (chainPrices[screenType] !== undefined) {
    return chainPrices[screenType];
  }

  // Fuzzy match
  const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normalizedSearch = normalize(screenType);
  const matchKey = Object.keys(chainPrices).find(
    (key) => normalize(key) === normalizedSearch
  );
  return matchKey ? chainPrices[matchKey] : null;
};

// ═══════════════════════════════════════════════
// Admin CRUD operations
// ═══════════════════════════════════════════════

export const upsertPrice = async (
  chainKey: string,
  screenType: string,
  price: number
) => {
  const { error } = await supabase
    .from("experience_prices")
    .upsert(
      { chain_key: chainKey, screen_type: screenType, price },
      { onConflict: "chain_key,screen_type" }
    );
  if (error) throw error;
  invalidatePriceCache();
};

export const deletePrice = async (chainKey: string, screenType: string) => {
  const { error } = await supabase
    .from("experience_prices")
    .delete()
    .eq("chain_key", chainKey)
    .eq("screen_type", screenType);
  if (error) throw error;
  invalidatePriceCache();
};

export const bulkSavePrices = async (
  prices: Record<string, Record<string, number>>
) => {
  // Build rows
  const rows: { chain_key: string; screen_type: string; price: number }[] = [];
  for (const [chain, types] of Object.entries(prices)) {
    for (const [screenType, price] of Object.entries(types)) {
      rows.push({ chain_key: chain, screen_type: screenType, price });
    }
  }

  // Use upsert instead of delete-all + insert
  // This updates existing rows and inserts new ones atomically
  if (rows.length > 0) {
    const { error: upsertError } = await supabase
      .from("experience_prices")
      .upsert(rows, { onConflict: "chain_key,screen_type" });
    if (upsertError) throw upsertError;
  }

  // Now delete any rows that are no longer in the prices object
  // (i.e., experiences the admin removed)
  const { data: existingRows, error: fetchError } = await supabase
    .from("experience_prices")
    .select("chain_key, screen_type");

  if (fetchError) throw fetchError;

  if (existingRows) {
    const keepSet = new Set(rows.map((r) => `${r.chain_key}::${r.screen_type}`));
    const toDelete = existingRows.filter(
      (row) => !keepSet.has(`${row.chain_key}::${row.screen_type}`)
    );

    for (const row of toDelete) {
      const { error } = await supabase
        .from("experience_prices")
        .delete()
        .eq("chain_key", row.chain_key)
        .eq("screen_type", row.screen_type);
      if (error) throw error;
    }
  }

  invalidatePriceCache();
};