/**
 * Steam Web API client with retry and timeout handling.
 * ESM module, Node 18+.
 */
import axios from 'axios';

const VANITY_URL = 'https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/';
const OWNED_GAMES_URL = 'https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/';

/**
 * Sleep for given milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Simple exponential backoff retry wrapper for HTTP requests.
 * @template T
 * @param {() => Promise<T>} fn - Function performing the request.
 * @param {{ retries?: number, baseDelayMs?: number, verbose?: boolean }} [opts]
 * @returns {Promise<T>}
 */
async function withRetry(fn, opts = {}) {
  const retries = opts.retries ?? 3;
  const baseDelayMs = opts.baseDelayMs ?? 500;
  let lastErr;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (opts.verbose) console.error(`[retry] attempt ${attempt + 1}/${retries}`);
      return await fn();
    } catch (err) {
      lastErr = err;
      const isLast = attempt === retries - 1;
      if (opts.verbose) console.error(`[retry] error: ${err?.message ?? err}`);
      if (isLast) break;
      const delay = baseDelayMs * 2 ** attempt;
      if (opts.verbose) console.error(`[retry] waiting ${delay}ms before next try`);
      await sleep(delay);
    }
  }
  throw lastErr;
}

/**
 * Resolve a vanity URL name to a SteamID64 string.
 * @param {string} vanity - Vanity name (the part after /id/ in profile URL)
 * @param {{ apiKey: string, timeoutMs?: number, verbose?: boolean }} options
 * @returns {Promise<string>} SteamID64 string
 */
export async function resolveVanity(vanity, { apiKey, timeoutMs = 15000, verbose = false }) {
  const params = { key: apiKey, vanityurl: vanity };
  const doRequest = async () => {
    if (verbose) console.error(`[http] GET ${VANITY_URL} params=${JSON.stringify(params)}`);
    const { data } = await axios.get(VANITY_URL, { params, timeout: timeoutMs });
    return data;
  };

  const data = await withRetry(doRequest, { retries: 3, verbose });
  const resp = data?.response;
  if (resp?.success === 1 && resp?.steamid) {
    return String(resp.steamid);
  }
  const message = resp?.message || 'Failed to resolve vanity URL';
  throw new Error(`Vanity resolve failed for "${vanity}": ${message}`);
}

/**
 * Get owned games for a SteamID64.
 * @param {string} steamid - SteamID64
 * @param {{ apiKey: string, timeoutMs?: number, verbose?: boolean }} options
 * @returns {Promise<Map<number, any>>} Map of appid -> game info
 */
export async function getOwnedGames(steamid, { apiKey, timeoutMs = 15000, verbose = false }) {
  const params = {
    key: apiKey,
    steamid,
    include_appinfo: 1,
    include_played_free_games: 1,
  };
  const doRequest = async () => {
    if (verbose) console.error(`[http] GET ${OWNED_GAMES_URL} params=${JSON.stringify(params)}`);
    const { data } = await axios.get(OWNED_GAMES_URL, { params, timeout: timeoutMs });
    return data;
  };

  const data = await withRetry(doRequest, { retries: 3, verbose });
  const games = data?.response?.games;
  if (!Array.isArray(games) || games.length === 0) {
    return new Map();
  }
  /** @type {Map<number, any>} */
  const map = new Map();
  for (const g of games) {
    if (g && typeof g.appid === 'number') {
      map.set(g.appid, g);
    }
  }
  return map;
}

