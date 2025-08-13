#!/usr/bin/env node
/**
 * Main CLI: steam-common
 */
import dotenv from 'dotenv';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

import { resolveVanity, getOwnedGames } from './steam.js';
import { normalizeToSteamId, intersectOwnedGames, buildOutputRows, isSteamId64 } from './logic.js';
import { printTable, printJson, warn, error, info } from './ui.js';

dotenv.config();

async function main() {
  const argv = yargs(hideBin(process.argv))
    .scriptName('steam-common')
    .usage('Usage: $0 --users <id|vanity> [<id|vanity> ...]')
    .option('users', {
      alias: 'u',
      type: 'string',
      array: true,
      describe: 'Steam user identifiers (SteamID64 or vanity names)'
    })
    .option('json', {
      type: 'boolean',
      default: false,
      describe: 'Output JSON instead of a table'
    })
    .option('timeout', {
      type: 'number',
      default: 15000,
      describe: 'HTTP timeout in milliseconds'
    })
    .option('verbose', {
      type: 'boolean',
      default: false,
      describe: 'Enable verbose logs'
    })
    .help()
    .version()
    .parse();

  const inputs = (argv.users || []).map(String).filter(Boolean);
  const verbose = Boolean(argv.verbose);
  const timeoutMs = Number(argv.timeout) || 15000;
  const apiKey = process.env.STEAM_API_KEY;

  if (!apiKey) {
    error('Environment variable STEAM_API_KEY is required. Set it in your environment or .env file.');
    process.exit(2);
  }

  if (inputs.length === 0) {
    error('No users provided. Use --users/-u to specify at least two users.');
    process.exit(2);
  }

  // Normalize inputs to SteamID64; treat failures individually.
  const normalized = await Promise.all(inputs.map(async (token) => {
    try {
      const steamid = await normalizeToSteamId(token, { apiKey, timeoutMs, verbose });
      return { token, steamid };
    } catch (e) {
      warn(`${e?.message || 'Failed to normalize user'} (input: ${token})`);
      return null;
    }
  }));

  // Deduplicate valid steamids.
  const validSteamIds = Array.from(new Set(normalized.filter(Boolean).map((x) => x.steamid)));

  if (validSteamIds.length < 2) {
    error('Fewer than two valid users after normalization. Provide at least two resolvable users.');
    process.exit(2);
  }

  // Fetch owned games for each valid user concurrently.
  const results = await Promise.all(validSteamIds.map(async (steamid) => {
    try {
      const map = await getOwnedGames(steamid, { apiKey, timeoutMs, verbose });
      if (map.size === 0) {
        warn(`No accessible owned games for user ${steamid}. Profile may be private or has zero games.`);
        return null;
      }
      return { steamid, map };
    } catch (e) {
      warn(`Failed to fetch owned games for ${steamid}: ${e?.message || e}`);
      return null;
    }
  }));

  const validResults = results.filter(Boolean);
  if (validResults.length < 2) {
    error('Fewer than two users with accessible owned games. Cannot compute intersection.');
    process.exit(2);
  }

  // Compute intersection of appids.
  const maps = validResults.map((r) => r.map);
  const commonAppIds = intersectOwnedGames(maps);

  if (commonAppIds.length === 0) {
    console.log('共通のゲームは見つかりませんでした (0 件)。');
    process.exit(0);
  }

  // Use the first user's map as representative for names.
  const representative = maps[0];
  const rows = buildOutputRows(commonAppIds, representative);

  if (argv.json) {
    printJson(rows);
  } else {
    printTable(rows);
  }
}

main().catch((err) => {
  error(`Unexpected error: ${err?.message || err}`);
  process.exit(1);
});

