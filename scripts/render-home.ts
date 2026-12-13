import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { PublicLayout } from '../src/components/PublicLayout.tsx';
import { AuthProvider } from '../src/context/AuthContext.tsx';
import { PublicDataProvider } from '../src/context/PublicDataContext.tsx';
import { HomePage } from '../src/pages/public/HomePage.tsx';

export function renderHome(): string {
  return renderToStaticMarkup(
    createElement(StaticRouter, {
      location: '/',
      children: createElement(AuthProvider, {
        children: createElement(PublicDataProvider, {
          children: createElement(PublicLayout, { children: createElement(HomePage) }),
        }),
      }),
    }),
  );
}
