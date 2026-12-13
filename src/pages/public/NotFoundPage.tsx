import { Link } from 'react-router-dom';

/** Página 404 dentro de la aplicación, para rutas que sí llegan al router. */
export function NotFoundPage() {
  return (
    <div className="page-container section-pad space-y-6">
      <p className="eyebrow">Error 404</p>
      <h1 className="display-title">Esta página no existe</h1>
      <p className="body-copy max-w-2xl">
        El enlace puede estar mal escrito o la página se movió. Puedes volver al inicio o seguir
        explorando el sitio.
      </p>
      <nav aria-label="Opciones de navegación" className="flex flex-wrap items-center gap-3">
        <Link to="/" className="btn btn-primary">Ir al inicio</Link>
        <Link to="/proyectos" className="btn btn-secondary">Ver proyectos</Link>
        <Link to="/vida-politica" className="btn btn-secondary">Vida política</Link>
        <Link to="/servicios" className="btn btn-secondary">Servicios</Link>
      </nav>
    </div>
  );
}
