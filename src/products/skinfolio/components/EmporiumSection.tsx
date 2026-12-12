import { memo, useDeferredValue, useMemo, useState } from 'react';
import { assetUrl } from '../api/catalog';
import { emporiumSkins, essencePrice, type EmporiumView } from '../model/emporium';
import type { Catalog, Ownership, Skin } from '../model/types';
import { ChromaCard } from './CollectionParts';

const views: [EmporiumView, string][] = [
  ['all', 'Todas las skins'],
  ['owned', 'Skins obtenidas'],
  ['first', 'Obtenidas sin chromas'],
];
const noChromas = new Set<number>();

type EmporiumProps = {
  prices: ReadonlyMap<number, number>;
  endsAt: number;
  catalog: Catalog;
  ownership: Ownership | null;
  query: string;
  onOpen: (skin: Skin, chromaId: number | null, sequence: Skin[]) => void;
};

export function EmporiumSection(props: EmporiumProps) {
  const [view, setView] = useState<EmporiumView>(props.ownership ? 'first' : 'all');
  const deferredView = useDeferredValue(view);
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
            disabled={!props.ownership && key !== 'all'}
            onClick={() => setView(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <EmporiumResults {...props} view={deferredView} />
    </section>
  );
}

const EmporiumResults = memo(function EmporiumResults({
  prices,
  endsAt,
  catalog,
  ownership,
  query,
  onOpen,
  view,
}: EmporiumProps & { view: EmporiumView }) {
  const skins = useMemo(
    () => emporiumSkins(catalog, ownership, view, query, prices),
    [prices, catalog, ownership, view, query],
  );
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
    <>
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
    </>
  );
});
