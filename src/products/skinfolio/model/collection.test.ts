import { describe, expect, it } from 'vitest';
import {
  buildChromaSections,
  buildSkinSections,
  chromaTotal,
  collectionHighlights,
  normalizeText,
  rarityTotals,
} from './collection';
import type { Catalog, Ownership, Skin } from './types';
import { emporiumSkins, activeEmporium } from './emporium';

const skins: Skin[] = [
  {
    id: 1,
    name: 'Corazón',
    rarity: 'epic',
    isLegacy: false,
    image: null,
    splash: null,
    chromaTotal: 1,
    chromas: [{ id: 11, name: 'Zafiro', colors: [], image: null }],
  },
  {
    id: 2,
    name: 'Antigua',
    rarity: 'mythic',
    isLegacy: true,
    image: null,
    splash: null,
    chromaTotal: 0,
    chromas: [],
  },
  {
    id: 3,
    name: 'Nueva',
    rarity: 'epic',
    isLegacy: false,
    image: null,
    splash: null,
    chromaTotal: 0,
    chromas: [],
  },
];
const champions = [
  { id: 1, name: 'Áhri' },
  { id: 2, name: 'Braum' },
];
const catalog: Catalog = {
  champions,
  championById: new Map(champions.map((champion) => [champion.id, champion])),
  skinsByChampion: new Map([
    [1, skins.slice(0, 2)],
    [2, skins.slice(2)],
  ]),
  skinById: new Map(skins.map((skin) => [skin.id, skin])),
  chromaById: new Map([[11, { skin: skins[0]!, chroma: skins[0]!.chromas[0]! }]]),
  totals: { skins: 3 },
};
const ownership: Ownership = {
  profile: null,
  ownedSkinIds: new Set([1]),
  ownedChromaIds: new Set([11]),
  chromasOwned: 1,
  chromasBySkin: new Map([[1, 1]]),
  masteryByChampion: new Map([
    [2, { points: 100 }],
    [1, { points: 10 }],
  ]),
  lastSyncAt: null,
  loot: null,
  wallet: null,
  flair: null,
  collectionValueRp: 0,
  pricedOwnedCount: 0,
  offers: [],
  matches: [],
  cosmetics: { wards: new Set(), emotes: new Set(), icons: new Set() },
  events: [],
  syncHistory: [],
};
const filters = {
  query: '',
  view: 'all' as const,
  sort: 'alpha' as const,
  rarities: new Set<string>(),
  legacy: false,
  withChromas: false,
};

describe('Skinfolio collection model', () => {
  it('only shows Emporium offers during the sale window', () => {
    const groups = [
      { startsAt: 1, endsAt: 5, priceEA: 2000, chromaIds: [15, 16] },
      { startsAt: 2, endsAt: 4, priceEA: 10000, chromaIds: [17] },
    ];
    expect(activeEmporium(groups, 0).prices.size).toBe(0);
    expect(activeEmporium(groups, 2)).toEqual({
      endsAt: 4,
      prices: new Map([
        [15, 2000],
        [16, 2000],
        [17, 10000],
      ]),
    });
    expect(activeEmporium(groups, 4).prices.size).toBe(2);
    expect(activeEmporium(groups, 5).prices.size).toBe(0);
  });
  it('checks the entire skin for owned colors before filtering Emporium offers', () => {
    const ids = [101, 102, 103];
    const prices = new Map(ids.map((id) => [id, 2000]));
    const saleSkins = skins.map((skin, i) => ({
      ...skin,
      chromas: [...skin.chromas, { id: ids[i]!, name: 'Rubí', colors: [], image: null }],
    }));
    const store = { ...catalog, skinsByChampion: new Map([[1, saleSkins]]) };
    const collection = { ...ownership, ownedSkinIds: new Set([1, 2]) };
    expect(emporiumSkins(store, null, 'all', 'ahri', prices)).toHaveLength(3);
    expect(emporiumSkins(store, collection, 'owned', '', prices).map((s) => s.id)).toEqual([1, 2]);
    expect(emporiumSkins(store, collection, 'first', 'rubi', prices)).toMatchObject([
      { id: 2, chromas: [{ name: 'Rubí', priceEA: 2000 }] },
    ]);
    expect(emporiumSkins(store, collection, 'owned', 'zafiro', prices)).toEqual([]);
  });
  it('normalizes accented search', () =>
    expect(normalizeText('ÁHRI corazón')).toBe('ahri corazon'));
  it('filters owned skins', () =>
    expect(
      buildSkinSections(catalog, ownership, { ...filters, view: 'owned' }).flatMap((section) =>
        section.skins.map((skin) => skin.id),
      ),
    ).toEqual([1]));
  it('counts completion over every champion skin, not only the filtered ones', () =>
    expect(
      buildSkinSections(catalog, ownership, { ...filters, view: 'missing' }).map(
        ({ champ, skins, ownedCount, total }) => ({
          champ: champ.id,
          skins: skins.map((skin) => skin.id),
          ownedCount,
          total,
        }),
      ),
    ).toEqual([
      { champ: 1, skins: [2], ownedCount: 1, total: 2 },
      { champ: 2, skins: [3], ownedCount: 0, total: 1 },
    ]));
  it('applies rarity and legacy flags', () =>
    expect(
      buildSkinSections(catalog, ownership, {
        ...filters,
        rarities: new Set(['mythic']),
        legacy: true,
      })[0]?.skins.map((skin) => skin.id),
    ).toEqual([2]));
  it('sorts mastery before completion and alphabetic alternatives', () =>
    expect(
      buildSkinSections(catalog, ownership, { ...filters, sort: 'mastery' })[0]?.champ.name,
    ).toBe('Braum'));
  it('sorts by completion ratio', () =>
    expect(
      buildSkinSections(catalog, ownership, { ...filters, sort: 'completion' })[0]?.champ.name,
    ).toBe('Áhri'));
  it('searches chroma names and derives totals', () => {
    expect(
      buildChromaSections(catalog, ownership, { ...filters, query: 'záfiro' })[0]?.entries[0]
        ?.chromas[0]?.id,
    ).toBe(11);
    expect(chromaTotal(catalog)).toBe(1);
    expect(rarityTotals(catalog, ownership).get('epic')).toEqual({ owned: 1, total: 2 });
  });
});

it('derives owned highlights, completion gaps, recent acquisitions and unexpired mastery offers', () => {
  const pictured = skins.map((skin) => ({
    ...skin,
    splash: '/art.jpg',
    rarity: skin.id === 2 ? 'kMythic' : 'kEpic',
  }));
  const picturedCatalog = {
    ...catalog,
    skinById: new Map(pictured.map((skin) => [skin.id, skin])),
    skinsByChampion: new Map([
      [1, pictured.slice(0, 2)],
      [2, pictured.slice(2)],
    ]),
  };
  const event = (itemId: number, acquiredAt = '2026-09-25') => ({
    itemId,
    itemType: 'skin',
    acquiredAt,
  });
  const offer = (skinId: number, saleEndsAt: string | null = null) => ({
    skinId,
    rp: 1000,
    saleRp: 500,
    discount: 50,
    saleEndsAt,
    owned: false,
  });
  const result = collectionHighlights(
    picturedCatalog,
    {
      ...ownership,
      ownedSkinIds: new Set([1, 3]),
      events: [
        event(1, '2026-09-24'),
        event(3),
        event(1),
        event(999),
        event(2),
        event(3, 'invalid'),
      ],
      offers: [offer(1), offer(2), offer(2, '2020-01-01'), offer(999)],
    },
    Date.parse('2026-09-26'),
  );
  expect(result.featured.map(({ skin }) => skin.id)).toEqual([3, 1]);
  expect(result.almostComplete.map(({ champ }) => champ.id)).toEqual([1]);
  expect(result.recentIds).toEqual([3, 1]);
  expect(result.favouriteOffers).toEqual([offer(2)]);
  expect(
    collectionHighlights(picturedCatalog, { ...ownership, ownedSkinIds: new Set([1, 2]) })
      .featured[0]?.skin.id,
  ).toBe(2);
  expect(
    collectionHighlights(picturedCatalog, {
      ...ownership,
      masteryByChampion: new Map(),
      offers: [offer(2)],
    }).favouriteOffers,
  ).toEqual([]);
});
