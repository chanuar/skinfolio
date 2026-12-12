import { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../api/catalog';
import { fetchEmporium } from '../api/ownership';
import { activeEmporium, emporiumSkins, essencePrice, type EmporiumView } from '../model/emporium';
import type { Catalog, EmporiumGroup, Ownership, Skin } from '../model/types';
import { ChromaCard } from './CollectionParts';

const views: [EmporiumView, string][] = [
  ['all', 'Todas las skins'],
  ['owned', 'Skins obtenidas'],
  ['first', 'Obtenidas sin chromas'],
];
const noChromas = new Set<number>();

export function EmporiumSection({
  catalog,
  ownership,
  query,
  onOpen,
}: {
  catalog: Catalog;
  ownership: Ownership | null;
  query: string;
  onOpen: (skin: Skin, chromaId: number | null, sequence: Skin[]) => void;
}) {
  const [view, setView] = useState<EmporiumView>(ownership ? 'first' : 'all');
  const [groups, setGroups] = useState<EmporiumGroup[] | 'error' | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let cancelled = false;
    fetchEmporium().then(
      (data) => {
        if (!cancelled) setGroups(data);
      },
      () => {
        if (!cancelled) setGroups('error');
      },
    );
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  const { prices, endsAt } = useMemo(
    () => activeEmporium(Array.isArray(groups) ? groups : [], now),
    [groups, now],
  );
  const skins = useMemo(
    () => (prices.size ? emporiumSkins(catalog, ownership, view, query, prices) : []),
    [prices, catalog, ownership, view, query],
  );
  if (groups === null)
    return (
      <p className="empty" role="status">
        Cargando el Emporium…
      </p>
    );
  if (groups === 'error')
    return (
      <p className="empty" role="alert">
        No se pudieron cargar las ofertas del Emporium.
      </p>
    );
  if (!prices.size) return <p className="empty">El Emporium de esencia azul está cerrado.</p>;
  const closingDate = new Date(endsAt).toLocaleString('es', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'UTC',
  });
  const count = skins.reduce((sum, skin) => sum + skin.chromas.length, 0);
  const minimum = skins.reduce(
    (sum, skin) => sum + Math.min(...skin.chromas.map((c) => c.priceEA)),
    0,
  );
  return (
    <section className="emporium" aria-label="Emporium de esencia azul">
      <div
        className="controls__row controls__row--filters"
        role="group"
        aria-label="Filtrar skins del Emporium"
      >
        {views.map(([key, label]) => (
          <button
            key={key}
            className={`chip ${view === key ? 'chip--active' : ''}`}
            aria-pressed={view === key}
            disabled={!ownership && key !== 'all'}
            onClick={() => setView(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="emporium__summary">
        <div role="status">
          <strong>
            {skins.length} {skins.length === 1 ? 'skin' : 'skins'} · {count}{' '}
            {count === 1 ? 'chroma' : 'chromas'}
          </strong>
          {view === 'first' && minimum > 0 && (
            <span>Desde {essencePrice(minimum)} por un chroma de cada skin</span>
          )}
        </div>
        <span>Hasta el {closingDate} UTC</span>
      </div>
      {!skins.length && (
        <p className="empty">No hay skins del Emporium que coincidan con estos filtros.</p>
      )}
      <div className="chromagrid">
        {skins.map((skin) => (
          <ChromaCard
            key={skin.id}
            skin={skin}
            skinOwned={ownership?.ownedSkinIds.has(skin.id)}
            chromas={skin.chromas}
            ownedChromaIds={ownership?.ownedChromaIds ?? noChromas}
            assetUrl={assetUrl}
            onOpen={(selected, id) => onOpen(selected, id ?? null, skins)}
          />
        ))}
      </div>
    </section>
  );
}
