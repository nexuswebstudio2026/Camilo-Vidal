import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CANDIDATE_STAGE_PATH } from '../../shared/records';
import { getSeoDocument, seoForPath, seoHtmlFile, SITE_URL, staticSeoPaths } from './seo-config';

test('el sitemap principal coincide con las páginas que tienen metadatos propios', () => {
  const sitemap = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8');
  const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  const pages = staticSeoPaths.map(seoForPath).filter((config) => config && !config.noindex);
  const documents = pages.map(getSeoDocument);

  assert.equal(documents.length, 9);
  assert.deepEqual(urls, documents.map(({ canonical }) => canonical));
  assert.ok(urls.includes(`${SITE_URL}${CANDIDATE_STAGE_PATH}`));
  assert.equal(new Set(documents.map(({ title }) => title)).size, documents.length);
  const images = documents.filter(({ canonical }) => canonical !== `${SITE_URL}${CANDIDATE_STAGE_PATH}`)
    .map(({ meta }) => meta.find(({ key }) => key === 'og:image')?.content);
  assert.equal(new Set(images).size, images.length);
  for (const image of images) {
    assert.ok(image?.startsWith(`${SITE_URL}/seo/`));
  }
});

test('Gana Pro y su alias sirven una página noindex sin metadatos promocionales', () => {
  for (const path of ['/proyectos/ganapro', '/proyectos/1', '/proyectos/GanaPro/']) {
    const config = seoForPath(path);
    assert.equal(seoHtmlFile(config), '_pages/noindex.html');
    assert.deepEqual(getSeoDocument(config).meta, [{ attribute: 'name', key: 'robots', content: 'noindex, follow' }]);
    assert.equal(getSeoDocument(config).canonical, undefined);
  }
  assert.equal(getSeoDocument(seoForPath('/proyectos/nexuswebstudio')).canonical, undefined);
});
