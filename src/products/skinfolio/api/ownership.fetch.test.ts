import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/config/supabase', () => ({
  supabaseEnvironment: {
    configured: true,
    url: 'https://example.supabase.co',
    publishableKey: 'publishable',
  },
}));

import { fetchEmporium, fetchOwnership } from './ownership';

const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

afterEach(() => vi.unstubAllGlobals());

describe('Skinfolio Supabase reads', () => {
  it('loads grouped Emporium prices and rejects invalid offers', async () => {
    const row = {
      starts_at: '2026-12-01',
      ends_at: '2027-01-01',
      price_ea: 2000,
      chroma_ids: [101, 102],
    };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(response([row]))
        .mockResolvedValueOnce(response([{ ...row, price_ea: 0 }])),
    );
    await expect(fetchEmporium()).resolves.toEqual([
      {
        startsAt: Date.parse(row.starts_at),
        endsAt: Date.parse(row.ends_at),
        priceEA: 2000,
        chromaIds: [101, 102],
      },
    ]);
    await expect(fetchEmporium()).rejects.toThrow('Datos del Emporium');
  });
  it('starts independent reads together and accepts a missing optional table', async () => {
    const releases: Array<() => void> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (input: RequestInfo | URL) =>
          new Promise<Response>((resolve) => {
            const missing = String(input).includes('/skin_prices?');
            releases.push(() =>
              resolve(missing ? response({ code: 'PGRST205' }, 404) : response([])),
            );
          }),
      ),
    );

    const pending = fetchOwnership();
    expect(fetch).toHaveBeenCalledTimes(10);
    releases.forEach((release) => release());

    await expect(pending).resolves.toMatchObject({
      ownership: expect.any(Object),
      warning: null,
    });
  });

  it('keeps base ownership but reports a genuine optional read failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(
          String(input).includes('/skin_prices?') ? response({ code: 'XX000' }, 500) : response([]),
        ),
      ),
    );

    await expect(fetchOwnership()).resolves.toMatchObject({
      ownership: expect.any(Object),
      warning: expect.stringContaining('HTTP 500'),
    });
  });

  it('values owned priced skins and lists active offers, unowned and deepest first', async () => {
    const future = '2999-01-01T00:00:00Z';
    const prices = [
      { skin_id: 1, rp: 1350, owned: true },
      { skin_id: 2, rp: 975, sale_rp: 487, discount: 50, sale_ends_at: future, owned: false },
      { skin_id: 3, rp: 1350, sale_rp: 405, discount: 70, sale_ends_at: future, owned: false },
      { skin_id: 4, rp: 520, sale_rp: 260, discount: 50, sale_ends_at: future, owned: true },
      { skin_id: 5, rp: 750, discount: 30, sale_ends_at: '2000-01-01T00:00:00Z', owned: false },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(response(String(input).includes('/skin_prices?') ? prices : [])),
      ),
    );

    const { ownership } = await fetchOwnership();

    expect(ownership?.collectionValueRp).toBe(1870);
    expect(ownership?.pricedOwnedCount).toBe(2);
    expect(ownership?.offers.map((offer) => offer.skinId)).toEqual([3, 2, 4]);
  });

  it('pages through tables longer than one Supabase response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        if (!String(input).includes('/owned_skins?')) return Promise.resolve(response([]));
        const range = (init?.headers as Record<string, string>).Range;
        const ids = range === '0-999' ? Array.from({ length: 1000 }, (_, i) => i) : [1000];
        return Promise.resolve(response(ids.map((skin_id) => ({ skin_id }))));
      }),
    );

    const { ownership } = await fetchOwnership();

    expect(ownership?.ownedSkinIds.size).toBe(1001);
  });
});
