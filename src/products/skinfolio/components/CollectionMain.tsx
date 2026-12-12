import type { ReactNode } from 'react';

export function CollectionMain({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skinfolio-skip" href="#main-content">
        Saltar al contenido
      </a>
      <main id="main-content" tabIndex={-1}>
        <header className="collection-intro">
          <div className="project-credit">
            <h1>
              Skinfolio <span>· Skins y chromas de League of Legends</span>
            </h1>
            <a href="https://github.com/chanuar/skinfolio">Ver código</a>
          </div>
          <p>
            Explora la colección de <a href="https://chanuar.com">Carlos Chanuar</a> por campeón.
            Abre una skin para ver sus chromas y comprobar cuáles tiene desbloqueados.
          </p>
        </header>
        {children}
      </main>
    </>
  );
}
