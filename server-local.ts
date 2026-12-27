import 'dotenv/config';
import { createApp } from './server';

const required = [
  'ADMIN_USERNAME',
  'ADMIN_PASSWORD_HASH|ADMIN_PASSWORD',
  'SESSION_SECRET',
  'GOOGLE_SERVICE_ACCOUNT_EMAIL',
  'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY|GOOGLE_SERVICE_ACCOUNT_JSON',
];
const missing = required.filter((key) => {
  if (key.includes('|')) return !key.split('|').some((k) => process.env[k]?.trim());
  return !process.env[key]?.trim();
});
if (missing.length) {
  console.warn(`[env] Faltan variables en .env: ${missing.join(', ')}`);
}

void createApp().then((app) => {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Servidor activo en http://0.0.0.0:${port} (${process.env.NODE_ENV || 'development'})`);
  });
}).catch((error) => {
  console.error('Error iniciando el servidor:', error);
  process.exit(1);
});
