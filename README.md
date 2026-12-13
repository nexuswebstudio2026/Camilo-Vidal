# Sitio Oficial y Panel Administrativo — Andrés Camilo Vidal Canchón

Aplicación web full-stack en español (`lang="es"`) con sitio público editorial, panel privado protegido mediante cookies `HttpOnly`, integración opcional con Google Sheets vía cuenta de servicio y módulo de auditoría de solo lectura con Gemini API en el servidor.

## Arquitectura implementada

- **Frontend (`src/`)**: React + TypeScript + Tailwind CSS v4 + React Router.
  - Paleta rojo escarlata (día `#d21f18`, noche `#ff4a35`). Tema automático por hora local (`6:00 a. m. – 5:59 p. m.` día; `6:00 p. m. – 5:59 a. m.` noche) con botón flotante global **Modo día / Modo noche** que fija la preferencia en `localStorage` (`camilo-theme-mode`) y opción **Auto** para volver al horario.
  - Animación navideña global (nieve y guirnalda), activa del 25 de noviembre al 6 de enero por defecto; se activa, desactiva y reprograma desde `/dashboard` → **Inicio / Panel** → **Animación navideña**.
  - Rutas públicas: `/`, `/vida-personal`, `/vida-politica`, `/vida-politica/presidente-jac`, `/vida-politica/presidente-jac/gestiones/:id`, `/vida-politica/secretario-jac`, `/proyectos`, `/historia`, `/iniciar-sesion`.
  - Panel privado: `/dashboard` con barra lateral colapsable pulsando el avatar `ACV` y módulos `Inicio / Panel`, `Vida política` (CRUD), `Proyectos` (CRUD), `Base de datos`, `Agentes de IA` y `Sitio público`.
- **Backend (`server.ts` + `server/`)**: Express + TypeScript organizado por servicios (`auth`, `sheets`, `ai`, `validation`, `config`).
  - Autenticación con hash `scrypt` + token HMAC-SHA256 en cookie `HttpOnly`, `SameSite=Lax`, más verificación de origen (`Origin`) contra CSRF.
  - Almacenamiento persistente local (`data/store.json`) y fotos subidas en `data/uploads/` (JPG, PNG o WebP, máximo 5 MB).
  - Sincronización opcional con Google Sheets API v4 mediante JWT RSA-SHA256 de cuenta de servicio. La pestaña de información usa `GOOGLE_SHEETS_INFORMATION_SHEET_NAME` (por defecto `Información`) y guarda la URL pública de la foto en `B2` cuando las credenciales están configuradas.

## Estructura de Google Sheets requerida

Si conectas Google Sheets, la primera fila de cada pestaña debe contener los encabezados exactos:

- **VidaPolitica** (`GOOGLE_SHEETS_SHEET_NAME`, por defecto `VidaPolitica`; el valor legacy `Registros` se ignora): `id`, `title`, `chronology_start`, `chronology_end`, `detail`, `status`, `visibility`, `sort_order`.
- **Proyectos** (`GOOGLE_SHEETS_PROJECTS_SHEET_NAME`, por defecto `Proyectos`): `id`, `type`, `title`, `organization`, `chronology_start`, `chronology_end`, `status`, `detail`, `visibility`, `sort_order`.
- **Gestiones Vida Política** (`GOOGLE_SHEETS_POLITICAL_MANAGEMENTS_SHEET_NAME`, por defecto `Gestiones Vida Política`): `id`, `political_record_id`, `title`, `category`, `chronology`, `status`, `detail`, `image_url`, `visibility`, `sort_order`, `source_url`, `url_original`.
- **Partes de gestiones** (`GOOGLE_SHEETS_MANAGEMENT_PARTS_SHEET_NAME`, por defecto `Partes de gestiones`): `id`, `management_id`, `title`, `detail`, `documentation_urls`, `sort_order`, `visibility`. Cada fila es una parte de la gestión indicada en `management_id`; `documentation_urls` acepta una o varias URL `http(s)` separadas por salto de línea, punto y coma o un arreglo JSON.

La pestaña **Proyectos** es la fuente única tanto de la ruta pública `/proyectos` (solo registros con `visibility === "publica"`) como del módulo **Proyectos** del panel `/dashboard`. Las altas, ediciones y bajas del panel se escriben de inmediato en esa misma pestaña; el servicio crea la pestaña y sus encabezados automáticamente si aún no existen.

`/vida-politica` funciona como índice de las dos etapas y también permite seleccionar cada registro público de **VidaPolitica**: al elegirlo se muestran las gestiones de **Gestiones Vida Política** cuyo `political_record_id` coincide con su `id`. Las páginas `/vida-politica/presidente-jac` y `/vida-politica/secretario-jac` muestran cada etapa por separado; la primera lista todas las gestiones vinculadas al registro `2` (presidencia de la JAC). Solo se publican las filas con `visibility === "publica"` y las que no contienen referencias a la etapa edil según `shared/visible-content.ts`. La columna `image_url` admite URLs `http(s)` o rutas `/uploads/...`; cuando está vacía, la gestión se muestra solo con texto. La columna `source_url` (URL `http(s)`) muestra debajo del título una vista de la publicación de Facebook con su imagen y texto reales (obtenidos de los metadatos OG y servidos por `/api/public/facebook-preview`), sin mostrar la URL en texto; las URLs tampoco se muestran en la cabecera de la página. La columna `url_original` guarda el enlace `share/p/...` tal como fue enviado; `source_url` conserva la URL canónica que se muestra en la web.

Cada tarjeta del listado enlaza a `/vida-politica/presidente-jac/gestiones/:id`, que muestra la gestión y, debajo, sus **partes** leídas de la pestaña **Partes de gestiones** (solo partes públicas cuya gestión padre sea visible), cada una con su texto y sus enlaces de documentación. La pestaña pública **Gestiones Vida Política** contiene las 18 gestiones restauradas (ids `1` a `18`; la fila `3` permanece en la hoja pero no se publica por la referencia edil). La pestaña original **Gestiones realizadas** se conserva como respaldo y no alimenta el sitio.

- **Caché y disponibilidad**: El backend cachea la lectura de Google Sheets por 60 segundos y respalda en `data/store.json`. Los cambios guardados en el panel se escriben de inmediato; si Google Sheets falla o no tiene credenciales, el panel reporta la incidencia sin ocultar el error y las rutas públicas continúan filtrando estrictamente `visibility === "publica"`.

## Tema y fechas navideñas

- El botón de tema está disponible en todo el sitio, incluido `/dashboard`. La primera pulsación guarda el modo elegido en el navegador; **Auto** elimina esa preferencia y restaura el cambio automático por hora.
- Las fechas navideñas se guardan en `data/store.json` con el resto de la configuración del sitio (Google Sheets solo sincroniza los enlaces de redes sociales). Se escriben como `AAAA-MM-DD`; la fecha final es inclusiva.
- Si la fecha final es anterior a la inicial, se interpreta como un periodo anual que cruza el año: con `2026-11-25` → `2026-01-06`, la animación aparece cada año entre el 25 de noviembre y el 6 de enero. Con fechas en orden normal se usa el rango exacto.
- La capa decorativa es `pointer-events: none` y respeta `prefers-reduced-motion`.

## Variables de entorno del servidor

Configura estas variables en `.env` (local, ignorado por Git) o en **Settings → Secrets** del servidor (nunca subas secretos al repositorio):

- `PORT`: Puerto HTTP (por defecto `3000`).
- `APP_URL`: URL pública de la aplicación.
- `SESSION_SECRET`: Cadena aleatoria larga para firmar cookies de sesión.
- `ADMIN_USERNAME`: Usuario administrador inicial en producción.
- `ADMIN_PASSWORD_HASH`: Hash `salt:hash` generado con `scrypt` para producción (o `ADMIN_PASSWORD` en desarrollo).
- `OPENAI_API_KEY`: Clave del servidor para generar respuestas de los agentes personalizados.
- `OPENAI_MODEL`: Modelo de OpenAI para los agentes personalizados (por defecto `gpt-6-luna`).
- `GEMINI_API_KEY`: Clave del servidor para el agente **Auditor Full Stack del sitio Camilo Vidal** y las auditorías programadas.
- `GOOGLE_SHEETS_SPREADSHEET_ID`: ID de la hoja de cálculo.
- `GOOGLE_SHEETS_SHEET_NAME`: Nombre de la pestaña de vida política (por defecto `VidaPolitica`; `Registros` se trata como valor legacy).
- `GOOGLE_SHEETS_PROJECTS_SHEET_NAME`: Pestaña de proyectos usada por `/proyectos` y por el panel (por defecto `Proyectos`).
- `GOOGLE_SHEETS_INFORMATION_SHEET_NAME`: Pestaña donde se guarda la URL de la foto (por defecto `Información`).
- `GOOGLE_SHEETS_POLITICAL_MANAGEMENTS_SHEET_NAME`: Pestaña de gestiones vinculadas a vida política (por defecto `Gestiones Vida Política`).
- `GOOGLE_SHEETS_ACADEMIC_SHEET_NAME`: Pestaña de vida académica (por defecto `Vida académica`).
- `GOOGLE_SHEETS_EMPLOYMENT_SHEET_NAME`: Pestaña de vida laboral (por defecto `Vida laboral`).
- `GOOGLE_SERVICE_ACCOUNT_JSON`: Contenido JSON completo de la cuenta de servicio (opcional si usas email + llave privada).
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`: Correo `client_email` de la cuenta de servicio.
- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`: Clave privada PEM de la cuenta de servicio (con `\n` escapados).

## Indexación (SEO)

`public/robots.txt` permite el rastreo de las páginas públicas y bloquea `/api/`, `/dashboard` y `/panel`. Declara dos sitemaps:

- `https://camilovidal.vercel.app/sitemap.xml`: Inicio, Vida académica, Vida laboral, Vida política, Proyectos, Servicios, Biografía (`/historia`) e Ingresar (`/iniciar-sesion`). Se **genera automáticamente** en cada build con `scripts/generate-sitemap.mjs` (`npm run build` y `npm run dev` lo ejecutan antes de arrancar, y `npm run sitemap` lo ejecuta solo). El `lastmod` de cada URL es la fecha del último commit que tocó su componente y vive en `scripts/sitemap-lastmod.json`, que es la fuente de verdad durante el build (así un clon limpio como el de Vercel no la convierte en la fecha del deploy). Para refrescar esas fechas tras cambiar páginas: `npm run sitemap:sync` y commit. El XML no se edita a mano.
- `https://camilovidal.vercel.app/sitemap-gestiones.xml`: fichas de gestión (`/vida-politica/presidente-jac/gestiones/{id}`). Se genera **en vivo** desde la hoja "Gestiones Vida Política", así que las gestiones nuevas aparecen sin desplegar. `api/app.ts` reconoce las rutas `sitemap*.xml` y las mapea a la raíz del dominio (no bajo `/api/`).

Los títulos, descripciones, URL canónica, datos para redes sociales (`og:*`, `twitter:*`) y datos estructurados (`Person`) de las ocho páginas se aplican en el navegador desde `src/lib/seo.ts`; las fichas de proyecto toman su título y descripción del propio registro. Además, cada ruta publica JSON-LD propio (`WebPage`, `CollectionPage`, `ProfilePage` o `Article`) con `BreadcrumbList`, y las fichas de proyecto y de gestión lo aplican con sus datos reales. Las páginas no listadas y los proyectos marcados como privados de indexación se publican con `noindex`. `public/404.html` es la página de error que Vercel sirve con estado 404 para rutas inexistentes, y `src/pages/public/NotFoundPage.tsx` cubre las rutas que llegan al router. Las fichas de gestión y de proyecto permiten compartir el enlace por WhatsApp, Facebook o portapapeles (`src/components/ShareButtons.tsx`). La propiedad `https://camilovidal.vercel.app/` está verificada en Google Search Console con la etiqueta `google-site-verification` de `index.html`; ahí se envían y revisan ambos sitemaps. La medición de tráfico se gestiona con Google Analytics, fuera de este repositorio.

## Instalación y ejecución local

```bash
npm install
npm test
npm run dev
```

Para compilar y ejecutar en modo producción:

```bash
npm run build
npm start
```
