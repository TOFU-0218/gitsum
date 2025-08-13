/**
 * UI helpers for output and messages.
 */
import Table from 'cli-table3';

/**
 * Print a table of games.
 * @param {{ appid: number, name: string, owners: string, median_playtime_min: string }[]} rows
 */
export function printTable(rows) {
  const table = new Table({
    head: ['appid', 'name', 'owners', 'median_playtime_min'],
    wordWrap: true,
  });
  for (const r of rows) {
    table.push([r.appid, r.name, r.owners, r.median_playtime_min]);
  }
  console.log(table.toString());
}

/**
 * Print JSON to stdout.
 * @param {any} data
 */
export function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

/**
 * Print a warning to stderr.
 * @param {string} msg
 */
export function warn(msg) {
  console.error(`Warning: ${msg}`);
}

/**
 * Print an error to stderr.
 * @param {string} msg
 */
export function error(msg) {
  console.error(`Error: ${msg}`);
}

/**
 * Print an info message to stderr (for verbose logs).
 * @param {string} msg
 */
export function info(msg) {
  console.error(msg);
}

