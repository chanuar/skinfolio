import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { argv } from 'node:process';
import { pathToFileURL, URL } from 'node:url';

assert(argv[2], 'Pass the local collector directory as the first argument');
const { findCredentials, lcuRequest } = await import(
  pathToFileURL(resolve(argv[2], 'lib/lcu.js')).href
);
const catalog = await lcuRequest(
  findCredentials(),
  '/lol-store/v1/catalog?inventoryType=' + encodeURIComponent('["CHAMPION_SKIN"]'),
);
const now = Date.now();
const prices = {};
const ids = new Set();
let startsAt, endsAt;
for (const { active, itemId, subInventoryType, sale } of catalog) {
  if (!active || subInventoryType !== 'RECOLOR' || !sale) continue;
  const price = sale.prices.find((p) => p.currency === 'IP');
  if (!price || !(Date.parse(sale.startDate) <= now && now < Date.parse(sale.endDate))) continue;
  startsAt ??= new Date(sale.startDate).toISOString();
  endsAt ??= new Date(sale.endDate).toISOString();
  assert.equal(new Date(sale.startDate).toISOString(), startsAt);
  assert.equal(new Date(sale.endDate).toISOString(), endsAt);
  assert(Number.isSafeInteger(itemId) && itemId > 0 && !ids.has(itemId));
  assert(Number.isSafeInteger(price.cost) && price.cost > 0);
  ids.add(itemId);
  (prices[price.cost] ??= []).push(itemId);
}
assert(ids.size, 'No active Emporium offers found');
for (const group of Object.values(prices)) group.sort((a, b) => a - b);
writeFileSync(
  new URL('../src/products/skinfolio/api/emporium.json', import.meta.url),
  JSON.stringify({ startsAt, endsAt, prices }) + '\n',
);
