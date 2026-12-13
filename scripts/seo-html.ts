import type { Plugin } from 'vite';
import { getSeoDocument, seoForPath, seoHtmlFile, staticSeoPaths, type SeoConfig } from '../src/lib/seo-config.ts';
import { renderHome } from './render-home.ts';

const SEO_PLACEHOLDER = '<!-- page-seo -->';
const APP_ROOT = '<div id="root"></div>';

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function renderSeoDocument(html: string, config: SeoConfig | null): string {
  if (!html.includes(SEO_PLACEHOLDER)) throw new Error('Falta el marcador de SEO en index.html.');

  const { title, canonical, meta, schema } = getSeoDocument(config);
  const tags = [`<title data-page-seo>${escapeHtml(title)}</title>`];
  if (canonical) tags.push(`<link data-page-seo rel="canonical" href="${escapeHtml(canonical)}" />`);

  tags.push(...meta.map(({ attribute, key, content }) => (
    `<meta data-page-seo ${attribute}="${key}" content="${escapeHtml(content)}" />`
  )));

  if (schema) {
    const json = JSON.stringify(schema).replaceAll('<', '\\u003c');
    tags.push(`<script data-page-seo type="application/ld+json" id="seo-structured-data">${json}</script>`);
  }

  const document = html.replace(SEO_PLACEHOLDER, () => tags.join('\n    '));
  if (config?.path !== '/') return document;
  if (!document.includes(APP_ROOT)) throw new Error('Falta el contenedor de la portada en index.html.');
  return document.replace(APP_ROOT, () => `<div id="root">${renderHome()}</div>`);
}

export function seoHtmlPlugin(): Plugin {
  return {
    name: 'camilo-page-seo',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        if (!context.server || context.path !== '/index.html') return html;
        const url = new URL(context.originalUrl ?? context.path, 'http://localhost');
        return renderSeoDocument(html, seoForPath(url.pathname));
      },
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset' || typeof index.source !== 'string') {
          throw new Error('Vite no generó el archivo HTML de la aplicación.');
        }

        const template = index.source;
        const pages = [...staticSeoPaths.map(seoForPath), null];
        for (const config of pages) {
          const fileName = seoHtmlFile(config);
          const source = renderSeoDocument(template, config);
          if (fileName === 'index.html') index.source = source;
          else this.emitFile({ type: 'asset', fileName, source });
        }
      },
    },
  };
}
