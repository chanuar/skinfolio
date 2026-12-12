import event from '../api/emporium.json';
import { normalizeText } from './collection';
import type { Catalog, Chroma, Ownership, Skin } from './types';

export type EmporiumView = 'all' | 'owned' | 'first';
type EmporiumSkin = Omit<Skin, 'chromas'> & { chromas: (Chroma & { priceEA: number })[] };
const amount = new Intl.NumberFormat('es', { useGrouping: true });
export const essencePrice = (value: number) => `${amount.format(value)} EA`;
export const endsAt = Date.parse(event.endsAt);
export function isEmporiumActive(now: number) {
  return Date.parse(event.startsAt) <= now && now < endsAt;
}

const prices = new Map<number, number>();
for (const [price, ids] of Object.entries(event.prices)) {
  for (const id of ids) prices.set(id, Number(price));
}

export function emporiumSkins(
  catalog: Catalog,
  ownership: Ownership | null,
  view: EmporiumView,
  search: string,
) {
  const query = normalizeText(search.trim());
  const results: EmporiumSkin[] = [];
  for (const champ of catalog.champions) {
    const matchesChampion = normalizeText(champ.name).includes(query);
    for (const skin of catalog.skinsByChampion.get(champ.id) ?? []) {
      if (view !== 'all' && !ownership?.ownedSkinIds.has(skin.id)) continue;
      if (view === 'first' && ownership?.chromasBySkin.has(skin.id)) continue;
      const matchesSkin = matchesChampion || normalizeText(skin.name).includes(query);
      const chromas = skin.chromas.flatMap((chroma) => {
        const priceEA = prices.get(chroma.id);
        return priceEA && (matchesSkin || normalizeText(chroma.name).includes(query))
          ? [{ ...chroma, priceEA }]
          : [];
      });
      if (chromas.length) results.push({ ...skin, chromas, chromaTotal: chromas.length });
    }
  }
  return results;
}
