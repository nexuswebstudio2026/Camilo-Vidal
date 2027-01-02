import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if ('serviceWorker' in navigator && import.meta.env.DEV) {
  // Development modules must stay fresh even after visiting the installed PWA.
  void navigator.serviceWorker.getRegistrations().then((registrations) => Promise.all(
    registrations.filter((registration) => {
      const url = registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL;
      return url && new URL(url).pathname === '/sw.js';
    }).map((registration) => registration.unregister()),
  )).catch(() => undefined);
} else if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // no-op: PWA registration failed
    });
  });
}
