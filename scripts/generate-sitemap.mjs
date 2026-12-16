import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Genera public/sitemap.xml antes de cada build.
//
// El `lastmod` de cada página sale de la fecha del último commit que tocó sus
// archivos fuente (dato real y estable, no la fecha del build). Se guarda en
// scripts/sitemap-lastmod.json para que el valor sobreviva a un clon limpio
// (Vercel descarga el repositorio y todos los mtime pasan a ser la hora del
// clon). El archivo versionado manda: solo se recalcula con `npm run sitemap:sync`
// o `node scripts/generate-sitemap.mjs --sync`, para que un clon superficial en
// el build no reescriba las fechas. Si una página no tiene fecha guardada, se
// usa el mtime del archivo y, en último caso, la fecha del build.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://camilovidal.vercel.app').replace(/\/+$/, '');
const buildDate = new Date().toISOString().slice(0, 10);
const datesFile = path.join(root, 'scripts', 'sitemap-lastmod.json');
const shouldSync = process.argv.includes('--sync') || process.env.SITEMAP_SYNC === '1';

const pages = [
  { path: '/', files: ['src/pages/public/HomePage.tsx'] },
  { path: '/vida-academica', files: ['src/pages/public/VidaAcademicaPage.tsx'] },
  { path: '/vida-laboral', files: ['src/pages/public/VidaLaboralPage.tsx'] },
  { path: '/vida-politica', files: ['src/pages/public/VidaPoliticaPage.tsx', 'src/components/PoliticalManagementPanel.tsx'] },
  { path: '/vida-politica/candidato-politico', files: ['src/pages/public/CandidateStagePage.tsx'] },
  { path: '/proyectos', files: ['src/pages/public/ProyectosPage.tsx'] },
  { path: '/servicios', files: ['src/pages/public/ServiciosPage.tsx'] },
  { path: '/historia', files: ['src/pages/public/HistoriaPage.tsx'] },
  { path: '/iniciar-sesion', files: ['src/pages/public/LoginPage.tsx'] },
];

function findGit() {
  if (process.env.GIT_BINARY) return process.env.GIT_BINARY;
  const candidates = ['git'];
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const desktop = path.join(localAppData, 'GitHubDesktop');
      try {
        const versions = fs
          .readdirSync(desktop)
          .filter((name) => name.startsWith('app-'))
          .sort()
          .reverse();
        for (const version of versions) {
          candidates.push(path.join(desktop, version, 'resources', 'app', 'git', 'cmd', 'git.exe'));
        }
      } catch {
        // GitHub Desktop no está instalado en esta máquina.
      }
    }
    candidates.push('C:\\Program Files\\Git\\cmd\\git.exe');
  }
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ['--version'], { cwd: root, stdio: 'ignore' });
      return candidate;
    } catch {
      // Se prueba el siguiente candidato.
    }
  }
  return null;
}

const git = findGit();

function commitDate(files) {
  if (!git) return null;
  try {
    const output = execFileSync(git, ['log', '-1', '--format=%cs', '--', ...files], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(output) ? output : null;
  } catch {
    return null;
  }
}

function mtimeDate(files) {
  let latest = 0;
  for (const relative of files) {
    try {
      latest = Math.max(latest, fs.statSync(path.join(root, relative)).mtimeMs);
    } catch {
      // Si el archivo no existe, se ignora.
    }
  }
  return latest > 0 ? new Date(latest).toISOString().slice(0, 10) : null;
}

let stored = {};
try {
  stored = JSON.parse(fs.readFileSync(datesFile, 'utf8'));
} catch {
  // Primera ejecución: todavía no hay fechas guardadas.
}

const dates = { ...stored };
for (const page of pages) {
  if (!shouldSync && dates[page.path]) continue;
  const fromGit = commitDate(page.files);
  if (fromGit) dates[page.path] = fromGit;
}

const serialized = `${JSON.stringify(Object.fromEntries(Object.keys(dates).sort().map((key) => [key, dates[key]])), null, 2)}\n`;
try {
  if (serialized !== `${JSON.stringify(stored, null, 2)}\n`) {
    fs.mkdirSync(path.dirname(datesFile), { recursive: true });
    fs.writeFileSync(datesFile, serialized, 'utf8');
  }
} catch {
  // En algunos entornos de build el repositorio es de solo lectura.
}

function lastModified(page) {
  return dates[page.path] || mtimeDate(page.files) || buildDate;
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
    `    <lastmod>${lastModified(page)}</lastmod>`,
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
console.log(
  `sitemap.xml generado con ${pages.length} URLs en ${path.relative(root, output)}` +
    (git ? '' : ' (git no encontrado: lastmod desde mtime)'),
);
