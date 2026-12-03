import type { MetadataRoute } from 'next';

import { BRAND_COLOR } from '@/lib/pwa/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KmNeto',
    short_name: 'KmNeto',
    description: 'Calcula cuánto ganas realmente como chofer de plataformas.',
    start_url: '/login',
    scope: '/',
    display: 'standalone',
    background_color: '#f5f7fa',
    theme_color: BRAND_COLOR,
    lang: 'es-MX',
    icons: [
      { src: '/pwa-icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon/maskable', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
