import test from 'node:test';
import assert from 'node:assert/strict';
import { socialHandle, socialHandleSummary } from './social-handles';
import type { SocialLinkItem } from '../../shared/types';

const link = (network: string, url: string): SocialLinkItem => ({ id: network, network, url, label: network, enabled: true });

test('extrae nombres de perfiles y reconoce diferencias sin asumir titularidad', () => {
  const result = socialHandleSummary([
    link('Facebook', 'https://www.facebook.com/CamiloVidalOf/'),
    link('YouTube', 'https://www.youtube.com/@camilovidalofi'),
    link('WhatsApp', 'https://wa.me/573000000000'),
  ]);
  assert.equal(result.differ, true);
  assert.equal(result.profiles.length, 2);
  assert.equal(result.profiles[0].handle, 'camilovidalof');
});

test('no interpreta identificadores de canales, publicaciones ni dominios ajenos como usuarios', () => {
  assert.equal(socialHandle(link('Facebook', 'https://facebook.com/profile.php?id=123')), null);
  assert.equal(socialHandle(link('YouTube', 'https://youtube.com/channel/ABC')), null);
  assert.equal(socialHandle(link('Instagram', 'https://instagram.com/p/ABC')), null);
  assert.equal(socialHandle(link('X', 'https://example.com/camilo')), null);
  assert.equal(socialHandle(link('X', 'https://x.com/camilo/status/123')), null);
  assert.equal(socialHandle(link('TikTok', 'https://www.tiktok.com/@camilo?lang=es')), 'camilo');
});
