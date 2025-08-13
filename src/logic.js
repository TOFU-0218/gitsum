/**
 * Core logic: normalization, set operations, and sorting/formatting.
 */
import { resolveVanity } from './steam.js';

/**
 * Check if a string looks like SteamID64 (16+ digits).
 * @param {string} input
 * @returns {boolean}
 */
export function isSteamId64(input) {
  return typeof input === 'string' && /^\d{16,}$/.test(input.trim());
}

/**
 * Normalize a user token (steamid or vanity) into SteamID64.
 * @param {string} idOrVanity
 * @param {{ apiKey: string, timeoutMs?: number, verbose?: boolean }} options
 * @returns {Promise<string>} SteamID64
 */
export async function normalizeToSteamId(idOrVanity, options) {
  const token = String(idOrVanity).trim();
  if (!token) throw new Error('Empty user identifier');
  if (isSteamId64(token)) return token;
  return resolveVanity(token, options);
}

/**
 * Compute intersection of appids across provided game maps.
 * @param {Map<number, any>[]} gameMaps
 * @returns {number[]} array of common appids
 */
export function intersectOwnedGames(gameMaps) {
  if (!Array.isArray(gameMaps) || gameMaps.length === 0) return [];
  // Start with keys from the first map
  let common = new Set([...gameMaps[0].keys()]);
  for (let i = 1; i < gameMaps.length; i++) {
    const set = new Set(gameMaps[i].keys());
    common = new Set([...common].filter((appid) => set.has(appid)));
    if (common.size === 0) break;
  }
  return [...common];
}

/**
 * Comparator for name ascending.
 * @param {{ name?: string }} a
 * @param {{ name?: string }} b
 */
export function sortByNameAsc(a, b) {
  const an = (a?.name || '').toLocaleLowerCase();
  const bn = (b?.name || '').toLocaleLowerCase();
  if (an < bn) return -1;
  if (an > bn) return 1;
  return 0;
}

/**
 * Build display rows from appids using a representative lookup map.
 * @param {number[]} appids
 * @param {Map<number, any>} representativeMap
 * @returns {{ appid: number, name: string, owners: string, median_playtime_min: string }[]}
 */
export function buildOutputRows(appids, representativeMap) {
  const rows = appids.map((appid) => {
    const g = representativeMap.get(appid) || {};
    return {
      appid,
      name: g.name || String(appid),
      owners: '-',
      median_playtime_min: '-',
    };
  });
  rows.sort(sortByNameAsc);
  return rows;
}

