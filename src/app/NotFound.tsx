import { Link } from 'react-router';
import '../products/skinfolio/skinfolio.css';

export function NotFound() {
  return (
    <div className="app">
      <a className="skinfolio-skip" href="#main-content">
        Saltar al contenido
      </a>
      <main id="main-content" tabIndex={-1}>
        <p className="project-credit">
          Skinfolio · Colección de League of Legends
          <span>
            Un proyecto de <a href="https://chanuar.com">Carlos Chanuar</a>
            {' · '}
            <a href="https://github.com/chanuar/skinfolio">Ver código</a>
          </span>
        </p>
        <section className="vault not-found" aria-labelledby="not-found-title">
          <p className="vault__label">Error 404</p>
          <h1 id="not-found-title" className="not-found__title">
            Esta skin no está en la colección
          </h1>
          <p className="not-found__text">
            La dirección que buscas no existe. Puede que el enlace esté mal escrito o que la página
            ya no esté disponible.
          </p>
          <Link className="not-found__action" to="/">
            Volver a la colección
          </Link>
        </section>
      </main>
    </div>
  );
}
