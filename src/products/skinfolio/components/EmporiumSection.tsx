import { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../api/catalog';
import {
  emporiumSkins,
  endsAt,
  essencePrice,
  isEmporiumActive,
  type EmporiumView,
} from '../model/emporium';
import type { Catalog, Ownership, Skin } from '../model/types';
import { ChromaCard } from './CollectionParts';

const views: [EmporiumView, string][] = [
  ['all', 'Todas las skins'],
  ['owned', 'Skins obtenidas'],
  ['first', 'Obtenidas sin chromas'],
];
const noChromas = new Set<number>();
const closingDate = new Date(endsAt).toLocaleString('es', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'UTC',
});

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
  const [active, setActive] = useState(() => isEmporiumActive(Date.now()));
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setActive(isEmporiumActive(Date.now())), 60000);
    return () => clearInterval(timer);
  }, [active]);
  const skins = useMemo(
    () => (active ? emporiumSkins(catalog, ownership, view, query) : []),
    [active, catalog, ownership, view, query],
  );
  if (!active) return <p className="empty">El Emporium de esencia azul está cerrado.</p>;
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
