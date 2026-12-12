import { CollectionMain } from '../products/skinfolio/components/CollectionMain';

export function Loading() {
  return (
    <div className="app">
      <CollectionMain>
        <p className="loading" role="status">
          Cargando catálogo y colección…
        </p>
      </CollectionMain>
    </div>
  );
}
