import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Genera public/sitemap.xml antes de cada build con el lastmod real de cada
// página (fecha de modificación de su componente). Si un archivo no existe,
// usa la fecha del build.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://camilovidal.vercel.app').replace(/\/+$/, '');
const buildDate = new Date().toISOString().slice(0, 10);

const pages = [
  { path: '/', files: ['src/pages/public/HomePage.tsx'] },
  { path: '/vida-academica', files: ['src/pages/public/VidaAcademicaPage.tsx'] },
  { path: '/vida-laboral', files: ['src/pages/public/VidaLaboralPage.tsx'] },
  { path: '/vida-politica', files: ['src/pages/public/VidaPoliticaPage.tsx', 'src/components/PoliticalManagementPanel.tsx'] },
  { path: '/proyectos', files: ['src/pages/public/ProyectosPage.tsx'] },
  { path: '/servicios', files: ['src/pages/public/ServiciosPage.tsx'] },
  { path: '/historia', files: ['src/pages/public/HistoriaPage.tsx'] },
  { path: '/iniciar-sesion', files: ['src/pages/public/LoginPage.tsx'] },
];

function lastModified(files) {
  let latest = 0;
  for (const relative of files) {
    try {
      latest = Math.max(latest, fs.statSync(path.join(root, relative)).mtimeMs);
    } catch {
      // Si el archivo no existe, se ignora y se usa la fecha del build.
    }
  }
  return latest > 0 ? new Date(latest).toISOString().slice(0, 10) : buildDate;
}

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const urls = pages
  .map((page) => [
    '  <url>',
    `    <loc>${escapeXml(`${SITE_URL}${page.path}`)}</loc>`,
    `    <lastmod>${lastModified(page.files)}</lastmod>`,
    '  </url>',
  ].join('\n'))
  .join('\n');

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<!-- Generado automáticamente por scripts/generate-sitemap.mjs. No editar a mano. -->',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  urls,
  '</urlset>',
  '',
].join('\n');

const output = path.join(root, 'public', 'sitemap.xml');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, xml, 'utf8');
console.log(`sitemap.xml generado con ${pages.length} URLs en ${path.relative(root, output)}`);
